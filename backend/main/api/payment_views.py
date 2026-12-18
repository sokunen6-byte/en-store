"""Bakong KHQR payment API views.

Flow:
1. ``POST /api/payments/khqr/`` creates a pending payment intent for the
   authenticated user's current basket and returns a dynamic KHQR payload.
2. The frontend renders the QR and polls
   ``POST /api/payments/khqr/<reference>/verify/``.
3. Once Bakong confirms the transaction details match the expected merchant,
   currency and amount, the basket is converted into a PAID order atomically.
"""

from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP
import logging
import uuid

from django.conf import settings
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from main import exceptions, models, payments
from . import serializers

logger = logging.getLogger(__name__)

PAYMENT_CURRENCY = "USD"


class _PaymentFlowError(Exception):
    """Internal error raised when a verified payment cannot be fulfilled."""


def _serialize_intent(intent):
    now = timezone.now()
    remaining = max(0, int((intent.expires_at - now).total_seconds()))
    return {
        "reference": intent.reference,
        "status": intent.status,
        "amount": f"{intent.amount:.2f}",
        "currency": intent.currency,
        "qr": intent.qr_payload,
        "merchant_name": str(
            getattr(settings, "BAKONG_MERCHANT_NAME", "EnStore") or "EnStore"
        ).strip(),
        "account_id": payments.effective_khqr_account_id(),
        "demo_mode": payments.khqr_demo_mode(),
        "expires_at": intent.expires_at.isoformat(),
        "expires_in": remaining,
        "order_id": intent.order_id,
    }


def _mark_expired_if_needed(intent):
    if intent.status == models.PaymentIntent.PENDING and intent.expires_at <= timezone.now():
        intent.status = models.PaymentIntent.EXPIRED
        intent.save(update_fields=["status", "updated_at"])
    return intent


def _basket_total(basket):
    lines = list(basket.basketline_set.select_related("product"))
    if not lines:
        raise _PaymentFlowError("Your cart is empty.")

    for line in lines:
        product = line.product
        if not product.active or not product.in_stock:
            raise _PaymentFlowError(
                f'"{product.name}" is currently unavailable or out of stock.'
            )

    total = sum(
        (line.product.price * line.quantity for line in lines),
        Decimal("0.00"),
    ).quantize(Decimal("0.01"), rounding=ROUND_HALF_UP)
    if total <= 0:
        raise _PaymentFlowError("Your cart total must be greater than zero.")
    return total


class KhqrPaymentCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_scope = "khqr"

    def post(self, request):
        if not payments.khqr_is_available():
            return Response(
                {"error": "KHQR payments are not configured on this server."},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )

        input_serializer = serializers.KhqrPaymentCreateSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)
        billing_address = get_object_or_404(
            models.Address,
            pk=input_serializer.validated_data["billing_address_id"],
            user=request.user,
        )
        shipping_address = get_object_or_404(
            models.Address,
            pk=input_serializer.validated_data["shipping_address_id"],
            user=request.user,
        )

        basket = (
            models.Basket.objects.filter(user=request.user, status=models.Basket.OPEN)
            .order_by("-id")
            .first()
        )
        if not basket:
            return Response(
                {"error": "No open cart found."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            amount = _basket_total(basket)
        except _PaymentFlowError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        reference = "ENS" + uuid.uuid4().hex[:20].upper()
        try:
            qr_payload, md5 = payments.create_khqr_payment(
                amount=amount,
                currency=PAYMENT_CURRENCY,
                reference=reference,
            )
        except payments.KhqrConfigurationError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        except payments.KhqrGatewayError as exc:
            return Response(
                {"error": str(exc)},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        ttl_seconds = int(getattr(settings, "BAKONG_PAYMENT_TTL_SECONDS", 300) or 300)
        try:
            with transaction.atomic():
                locked_basket = (
                    models.Basket.objects.select_for_update()
                    .filter(pk=basket.pk, user=request.user, status=models.Basket.OPEN)
                    .first()
                )
                if not locked_basket:
                    raise _PaymentFlowError(
                        "Your cart changed. Please review it and try again."
                    )

                locked_amount = _basket_total(locked_basket)
                if locked_amount != amount:
                    raise _PaymentFlowError(
                        "Your cart total changed. Please review it and try again."
                    )

                now = timezone.now()
                models.PaymentIntent.objects.filter(
                    user=request.user, status=models.PaymentIntent.PENDING
                ).update(status=models.PaymentIntent.EXPIRED, updated_at=now)

                intent = models.PaymentIntent.objects.create(
                    reference=reference,
                    user=request.user,
                    basket=locked_basket,
                    billing_address=billing_address,
                    shipping_address=shipping_address,
                    amount=amount,
                    currency=PAYMENT_CURRENCY,
                    md5=md5,
                    qr_payload=qr_payload,
                    expires_at=now + timedelta(seconds=ttl_seconds),
                )
        except _PaymentFlowError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_409_CONFLICT)

        return Response(_serialize_intent(intent), status=status.HTTP_201_CREATED)


class KhqrPaymentStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_scope = "khqr"

    def get(self, request, reference):
        intent = get_object_or_404(
            models.PaymentIntent, reference=reference, user=request.user
        )
        intent = _mark_expired_if_needed(intent)
        return Response(_serialize_intent(intent))


class KhqrPaymentVerifyView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_scope = "khqr"

    def post(self, request, reference):
        intent = get_object_or_404(
            models.PaymentIntent, reference=reference, user=request.user
        )
        if intent.status in (
            models.PaymentIntent.PAID,
            models.PaymentIntent.EXPIRED,
            models.PaymentIntent.FAILED,
        ):
            return Response(_serialize_intent(intent))

        intent = _mark_expired_if_needed(intent)
        if intent.status != models.PaymentIntent.PENDING:
            return Response(_serialize_intent(intent))

        if payments.khqr_demo_mode():
            demo_confirm = request.data.get("demo_confirm")
            confirmed = str(demo_confirm).strip().lower() in (
                "true",
                "1",
                "yes",
                "on",
            )
            if not confirmed:
                # Auto-polling stays pending in demo mode until the user
                # explicitly clicks "I Have Completed Payment".
                return Response(_serialize_intent(intent))
            data = {
                "hash": f"demo-{intent.reference}",
                "fromAccountId": "demo-customer@bakong",
                "toAccountId": payments.effective_khqr_account_id(),
                "currency": intent.currency,
                "amount": float(intent.amount),
                "demo": True,
            }
        else:
            try:
                data = payments.verify_khqr_payment(intent.md5)
            except payments.KhqrConfigurationError as exc:
                return Response(
                    {"error": str(exc)},
                    status=status.HTTP_503_SERVICE_UNAVAILABLE,
                )
            except payments.KhqrGatewayError as exc:
                return Response(
                    {"error": str(exc)},
                    status=status.HTTP_502_BAD_GATEWAY,
                )

        if not data:
            return Response(_serialize_intent(intent))

        if not payments.validate_paid_transaction(
            data,
            expected_amount=intent.amount,
            expected_currency=intent.currency,
        ):
            logger.warning(
                "KHQR payment validation failed for reference=%s", intent.reference
            )
            return Response(_serialize_intent(intent))

        try:
            with transaction.atomic():
                locked = models.PaymentIntent.objects.select_for_update().get(
                    pk=intent.pk
                )
                if locked.status == models.PaymentIntent.PAID:
                    return Response(_serialize_intent(locked))
                if locked.status == models.PaymentIntent.FAILED:
                    return Response(_serialize_intent(locked))

                basket = (
                    models.Basket.objects.select_for_update()
                    .filter(
                        pk=locked.basket_id,
                        user=request.user,
                        status=models.Basket.OPEN,
                    )
                    .first()
                )
                if not basket:
                    raise _PaymentFlowError(
                        "Your cart is no longer available for checkout."
                    )

                try:
                    order = basket.create_order(
                        billing_address=locked.billing_address,
                        shipping_address=locked.shipping_address,
                    )
                except exceptions.BasketException as exc:
                    raise _PaymentFlowError(str(exc)) from exc

                order.status = models.Order.PAID
                order.save(update_fields=["status"])

                locked.status = models.PaymentIntent.PAID
                locked.paid_at = timezone.now()
                locked.order = order
                locked.bakong_response = data
                locked.save(
                    update_fields=[
                        "status",
                        "paid_at",
                        "order",
                        "bakong_response",
                        "updated_at",
                    ]
                )
                serialized = _serialize_intent(locked)
        except _PaymentFlowError as exc:
            models.PaymentIntent.objects.filter(pk=intent.pk).exclude(
                status=models.PaymentIntent.PAID
            ).update(
                status=models.PaymentIntent.FAILED,
                bakong_response=data,
                updated_at=timezone.now(),
            )
            logger.error(
                "Verified KHQR payment could not be fulfilled: reference=%s reason=%s",
                intent.reference,
                exc,
            )
            return Response(
                {
                    "error": (
                        "Payment was received but the order could not be completed: "
                        f"{exc} Please contact support with reference {intent.reference}."
                    ),
                    "reference": intent.reference,
                },
                status=status.HTTP_409_CONFLICT,
            )

        return Response(serialized)


class KhqrPaymentCancelView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_scope = "khqr"

    def post(self, request, reference):
        intent = get_object_or_404(
            models.PaymentIntent, reference=reference, user=request.user
        )
        if intent.status == models.PaymentIntent.PENDING:
            intent.status = models.PaymentIntent.EXPIRED
            intent.save(update_fields=["status", "updated_at"])
        return Response(_serialize_intent(intent))
