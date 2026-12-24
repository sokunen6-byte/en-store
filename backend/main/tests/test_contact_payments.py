from datetime import timedelta
from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.core.cache import cache
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from main import models

FAKE_MD5 = "a" * 32
FAKE_QR = "00020101021229300012ENSTOREKHQR5303USD540550.005802KH"


class FakeKhqrResponse(str):
    def __new__(cls, value, md5=FAKE_MD5):
        instance = super().__new__(cls, value)
        instance.md5 = md5
        return instance


class ContactMessageAPITests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()

    def test_contact_api_stores_valid_message_and_validates_input(self):
        res = self.client.post(
            "/api/contact/",
            {
                "name": "  Sokha Vanna  ",
                "email": "sokha@example.com",
                "message": "  Do you ship to Siem Reap?  ",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertTrue(res.data["ok"])
        message = models.ContactMessage.objects.get(pk=res.data["id"])
        self.assertEqual(message.name, "Sokha Vanna")
        self.assertEqual(message.message, "Do you ship to Siem Reap?")
        self.assertFalse(message.is_read)

        bad_email = self.client.post(
            "/api/contact/",
            {"name": "Sokha", "email": "not-an-email", "message": "Hello"},
            format="json",
        )
        self.assertEqual(bad_email.status_code, 400)

        blank_message = self.client.post(
            "/api/contact/",
            {"name": "Sokha", "email": "sokha@example.com", "message": "   "},
            format="json",
        )
        self.assertEqual(blank_message.status_code, 400)

        get_res = self.client.get("/api/contact/")
        self.assertEqual(get_res.status_code, 405)


@override_settings(
    BAKONG_DEV_TOKEN="test-developer-token",
    BAKONG_API_BASE_URL="",
    BAKONG_ACCOUNT_ID="enstore@aba",
    BAKONG_MERCHANT_NAME="EnStore",
    BAKONG_MERCHANT_CITY="Phnom Penh",
    BAKONG_PHONE_NUMBER="",
    BAKONG_PAYMENT_TTL_SECONDS=300,
)
class KhqrPaymentAPITests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.user = models.User.objects.create_user(
            email="buyer@example.com",
            password="StrongPassword!2026",
            first_name="Buyer",
            last_name="One",
        )
        self.other_user = models.User.objects.create_user(
            email="other@example.com",
            password="StrongPassword!2026",
        )
        self.product = models.Product.objects.create(
            name="Ceramic Pour-Over",
            slug="ceramic-pour-over",
            price=Decimal("25.00"),
            active=True,
            in_stock=True,
        )
        self.address = models.Address.objects.create(
            user=self.user,
            name="Buyer One",
            address1="123 Main St",
            zip_code="12000",
            city="Phnom Penh",
            country="cam",
        )
        self.other_address = models.Address.objects.create(
            user=self.other_user,
            name="Other User",
            address1="456 Other St",
            zip_code="12000",
            city="Phnom Penh",
            country="cam",
        )
        self.basket = models.Basket.objects.create(
            user=self.user, status=models.Basket.OPEN
        )
        self.line = models.BasketLine.objects.create(
            basket=self.basket, product=self.product, quantity=2
        )
        self.client.force_authenticate(user=self.user)

        self.khqr_client = MagicMock()
        self.khqr_client.create_qr.return_value = FakeKhqrResponse(FAKE_QR)
        self.khqr_client.get_payment.return_value = None
        self.client_patcher = patch(
            "main.payments._get_khqr_client", return_value=self.khqr_client
        )
        self.mock_get_client = self.client_patcher.start()
        self.addCleanup(self.client_patcher.stop)

    def _create_payment(self):
        res = self.client.post(
            "/api/payments/khqr/",
            {
                "billing_address_id": self.address.id,
                "shipping_address_id": self.address.id,
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201, res.data)
        return res

    def _paid_data(self, **overrides):
        data = {
            "hash": "transaction-hash",
            "fromAccountId": "customer@aba",
            "toAccountId": "enstore@aba",
            "currency": "USD",
            "amount": 50.0,
        }
        data.update(overrides)
        return data

    def test_khqr_create_requires_auth_and_configuration(self):
        anonymous = APIClient()
        res_anon = anonymous.post(
            "/api/payments/khqr/",
            {
                "billing_address_id": self.address.id,
                "shipping_address_id": self.address.id,
            },
            format="json",
        )
        self.assertEqual(res_anon.status_code, 401)

        with override_settings(
            BAKONG_DEV_TOKEN="", BAKONG_ACCOUNT_ID="", KHQR_DEMO_MODE=False
        ):
            res_unconfigured = self.client.post(
                "/api/payments/khqr/",
                {
                    "billing_address_id": self.address.id,
                    "shipping_address_id": self.address.id,
                },
                format="json",
            )
        self.assertEqual(res_unconfigured.status_code, 503)
        self.assertEqual(models.PaymentIntent.objects.count(), 0)

    def test_khqr_demo_mode_generates_qr_and_confirms_manually(self):
        with override_settings(
            BAKONG_DEV_TOKEN="",
            BAKONG_ACCOUNT_ID="",
            KHQR_DEMO_MODE=True,
            KHQR_DEMO_ACCOUNT_ID="enstore@demo",
            KHQR_DEMO_QR_PAYLOAD="",
        ):
            create_res = self._create_payment()
            self.assertTrue(create_res.data["demo_mode"])
            self.assertEqual(create_res.data["account_id"], "enstore@demo")
            self.assertTrue(create_res.data["qr"].startswith("000201"))
            ref = create_res.data["reference"]

            # Auto-poll without explicit confirmation stays pending.
            poll_res = self.client.post(f"/api/payments/khqr/{ref}/verify/")
            self.assertEqual(poll_res.status_code, 200)
            self.assertEqual(poll_res.data["status"], "pending")
            self.assertEqual(models.Order.objects.count(), 0)

            # Explicit confirmation simulates a successful payment.
            verify_res = self.client.post(
                f"/api/payments/khqr/{ref}/verify/",
                {"demo_confirm": True},
                format="json",
            )
            self.assertEqual(verify_res.status_code, 200, verify_res.data)
            self.assertEqual(verify_res.data["status"], "paid")
            order = models.Order.objects.get(pk=verify_res.data["order_id"])
            self.assertEqual(order.status, models.Order.PAID)
            self.khqr_client.get_payment.assert_not_called()

    def test_khqr_demo_mode_allows_retry_with_static_qr_payload(self):
        with override_settings(
            BAKONG_DEV_TOKEN="",
            BAKONG_ACCOUNT_ID="",
            KHQR_DEMO_MODE=True,
            KHQR_DEMO_ACCOUNT_ID="EN SOKUN",
            KHQR_DEMO_QR_PAYLOAD="000201010211REAL-QR-PAYLOAD",
        ):
            first = self._create_payment()
            second = self._create_payment()

        self.assertEqual(first.data["qr"], "000201010211REAL-QR-PAYLOAD")
        self.assertEqual(second.data["qr"], first.data["qr"])
        self.assertNotEqual(first.data["reference"], second.data["reference"])

        intents = list(models.PaymentIntent.objects.order_by("id"))
        self.assertEqual(len(intents), 2)
        self.assertNotEqual(intents[0].md5, intents[1].md5)

    def test_khqr_create_uses_server_basket_total_and_returns_qr(self):
        res = self._create_payment()
        self.assertEqual(res.data["status"], "pending")
        self.assertEqual(res.data["amount"], "50.00")
        self.assertEqual(res.data["currency"], "USD")
        self.assertEqual(res.data["qr"], FAKE_QR)
        self.assertEqual(res.data["merchant_name"], "EnStore")
        self.assertEqual(res.data["account_id"], "enstore@aba")
        self.assertIsNone(res.data["order_id"])
        self.assertGreater(res.data["expires_in"], 0)

        intent = models.PaymentIntent.objects.get(reference=res.data["reference"])
        self.assertEqual(intent.amount, Decimal("50.00"))
        self.assertEqual(intent.basket, self.basket)
        self.assertEqual(intent.status, models.PaymentIntent.PENDING)
        self.assertEqual(intent.md5, FAKE_MD5)

        kwargs = self.khqr_client.create_qr.call_args.kwargs
        self.assertEqual(kwargs["amount"], 50.0)
        self.assertEqual(kwargs["currency"], "USD")
        self.assertEqual(kwargs["account_id"], "enstore@aba")
        self.assertEqual(kwargs["merchant_name"], "EnStore")
        self.assertEqual(kwargs["bill_number"], res.data["reference"])

    def test_khqr_create_validates_basket_and_address_ownership(self):
        res_other_address = self.client.post(
            "/api/payments/khqr/",
            {
                "billing_address_id": self.other_address.id,
                "shipping_address_id": self.other_address.id,
            },
            format="json",
        )
        self.assertEqual(res_other_address.status_code, 404)

        self.line.delete()
        res_empty = self.client.post(
            "/api/payments/khqr/",
            {
                "billing_address_id": self.address.id,
                "shipping_address_id": self.address.id,
            },
            format="json",
        )
        self.assertEqual(res_empty.status_code, 400)

    def test_khqr_verify_unpaid_keeps_intent_pending(self):
        create_res = self._create_payment()
        ref = create_res.data["reference"]
        self.khqr_client.get_payment.return_value = None

        verify_res = self.client.post(f"/api/payments/khqr/{ref}/verify/")
        self.assertEqual(verify_res.status_code, 200)
        self.assertEqual(verify_res.data["status"], "pending")
        self.assertIsNone(verify_res.data["order_id"])
        self.assertEqual(models.Order.objects.count(), 0)
        self.basket.refresh_from_db()
        self.assertEqual(self.basket.status, models.Basket.OPEN)

    def test_khqr_verify_paid_creates_paid_order_idempotently(self):
        create_res = self._create_payment()
        ref = create_res.data["reference"]
        self.khqr_client.get_payment.return_value = self._paid_data()

        verify_res = self.client.post(f"/api/payments/khqr/{ref}/verify/")
        self.assertEqual(verify_res.status_code, 200, verify_res.data)
        self.assertEqual(verify_res.data["status"], "paid")
        order_id = verify_res.data["order_id"]
        self.assertIsNotNone(order_id)

        order = models.Order.objects.get(pk=order_id)
        self.assertEqual(order.status, models.Order.PAID)
        self.assertEqual(order.user, self.user)
        self.assertEqual(order.lines.count(), 2)
        self.assertEqual(order.lines.first().unit_price, Decimal("25.00"))

        self.basket.refresh_from_db()
        self.assertEqual(self.basket.status, models.Basket.SUBMITTED)
        intent = models.PaymentIntent.objects.get(reference=ref)
        self.assertEqual(intent.status, models.PaymentIntent.PAID)
        self.assertEqual(intent.order_id, order.id)
        self.assertIsNotNone(intent.paid_at)
        self.assertEqual(intent.bakong_response["hash"], "transaction-hash")

        # Repeated verification must be idempotent and must not call Bakong again.
        verify_again = self.client.post(f"/api/payments/khqr/{ref}/verify/")
        self.assertEqual(verify_again.status_code, 200)
        self.assertEqual(verify_again.data["order_id"], order_id)
        self.assertEqual(models.Order.objects.count(), 1)
        self.assertEqual(self.khqr_client.get_payment.call_count, 1)

        status_res = self.client.get(f"/api/payments/khqr/{ref}/")
        self.assertEqual(status_res.status_code, 200)
        self.assertEqual(status_res.data["status"], "paid")
        self.assertEqual(status_res.data["order_id"], order_id)

    def test_khqr_verify_rejects_mismatched_transaction_details(self):
        create_res = self._create_payment()
        ref = create_res.data["reference"]

        for bad_data in (
            self._paid_data(amount=49.99),
            self._paid_data(currency="KHR"),
            self._paid_data(toAccountId="someone-else@aba"),
        ):
            self.khqr_client.get_payment.return_value = bad_data
            verify_res = self.client.post(f"/api/payments/khqr/{ref}/verify/")
            self.assertEqual(verify_res.status_code, 200)
            self.assertEqual(verify_res.data["status"], "pending")
            self.assertIsNone(verify_res.data["order_id"])

        self.assertEqual(models.Order.objects.count(), 0)
        intent = models.PaymentIntent.objects.get(reference=ref)
        self.assertEqual(intent.status, models.PaymentIntent.PENDING)

    def test_khqr_pending_payment_locks_basket_until_cancelled(self):
        create_res = self._create_payment()
        ref = create_res.data["reference"]

        add_res = self.client.post(
            "/api/basket/", {"product_id": self.product.id, "quantity": 1}, format="json"
        )
        self.assertEqual(add_res.status_code, 409)

        patch_res = self.client.patch(
            f"/api/basket/items/{self.line.id}/", {"quantity": 3}, format="json"
        )
        self.assertEqual(patch_res.status_code, 409)

        delete_res = self.client.delete(f"/api/basket/items/{self.line.id}/")
        self.assertEqual(delete_res.status_code, 409)

        checkout_res = self.client.post(
            "/api/orders/checkout/",
            {
                "billing_address_id": self.address.id,
                "shipping_address_id": self.address.id,
            },
            format="json",
        )
        self.assertEqual(checkout_res.status_code, 409)

        cancel_res = self.client.post(f"/api/payments/khqr/{ref}/cancel/")
        self.assertEqual(cancel_res.status_code, 200)
        self.assertEqual(cancel_res.data["status"], "expired")

        patch_ok = self.client.patch(
            f"/api/basket/items/{self.line.id}/", {"quantity": 3}, format="json"
        )
        self.assertEqual(patch_ok.status_code, 200)

    def test_khqr_payment_ownership_and_expiry(self):
        create_res = self._create_payment()
        ref = create_res.data["reference"]

        self.client.force_authenticate(user=self.other_user)
        self.assertEqual(self.client.get(f"/api/payments/khqr/{ref}/").status_code, 404)
        self.assertEqual(self.client.post(f"/api/payments/khqr/{ref}/verify/").status_code, 404)
        self.assertEqual(self.client.post(f"/api/payments/khqr/{ref}/cancel/").status_code, 404)

        self.client.force_authenticate(user=self.user)
        models.PaymentIntent.objects.filter(reference=ref).update(
            expires_at=timezone.now() - timedelta(seconds=1)
        )
        self.khqr_client.get_payment.reset_mock()
        verify_res = self.client.post(f"/api/payments/khqr/{ref}/verify/")
        self.assertEqual(verify_res.status_code, 200)
        self.assertEqual(verify_res.data["status"], "expired")
        self.assertIsNone(verify_res.data["order_id"])
        self.assertEqual(self.khqr_client.get_payment.call_count, 0)
        self.assertEqual(models.Order.objects.count(), 0)

        # An expired payment no longer locks the cart.
        patch_res = self.client.patch(
            f"/api/basket/items/{self.line.id}/", {"quantity": 1}, format="json"
        )
        self.assertEqual(patch_res.status_code, 200)

    def test_khqr_gateway_errors_return_502_without_failing_intent(self):
        from main import payments as payment_service

        create_res = self._create_payment()
        ref = create_res.data["reference"]
        self.khqr_client.get_payment.side_effect = RuntimeError("Bakong timeout")

        verify_res = self.client.post(f"/api/payments/khqr/{ref}/verify/")
        self.assertEqual(verify_res.status_code, 502)
        self.assertIn("error", verify_res.data)
        intent = models.PaymentIntent.objects.get(reference=ref)
        self.assertEqual(intent.status, models.PaymentIntent.PENDING)
        self.assertTrue(payment_service.khqr_is_configured())


class KhqrServiceTests(TestCase):
    @override_settings(
        BAKONG_DEV_TOKEN="test-developer-token",
        BAKONG_API_BASE_URL="",
        BAKONG_ACCOUNT_ID="enstore@aba",
        BAKONG_MERCHANT_NAME="EnStore",
        BAKONG_MERCHANT_CITY="Phnom Penh",
        BAKONG_PHONE_NUMBER="",
    )
    def test_local_khqr_payload_generation(self):
        from main import payments

        qr, md5 = payments.create_khqr_payment(
            amount=Decimal("12.50"), currency="USD", reference="ENS-TEST-001"
        )
        self.assertTrue(qr.startswith("000201"))
        self.assertEqual(len(md5), 32)
        self.assertRegex(md5, r"^[0-9a-f]{32}$")
        self.assertNotEqual(qr, md5)
        self.assertTrue(payments.khqr_is_configured())

    @override_settings(
        BAKONG_DEV_TOKEN="", BAKONG_ACCOUNT_ID="", KHQR_DEMO_MODE=False
    )
    def test_unconfigured_service_refuses_to_generate(self):
        from main import payments

        with self.assertRaises(payments.KhqrConfigurationError):
            payments.create_khqr_payment(
                amount=Decimal("1.00"), currency="USD", reference="ENS-TEST-002"
            )

    @override_settings(
        DEBUG=False,
        TESTING=False,
        BAKONG_DEV_TOKEN="",
        BAKONG_ACCOUNT_ID="",
        KHQR_DEMO_MODE=True,
        KHQR_DEMO_ACCOUNT_ID="enstore@demo",
        KHQR_DEMO_QR_PAYLOAD="",
    )
    def test_demo_mode_is_refused_outside_debug_or_tests(self):
        from main import payments

        self.assertFalse(payments.khqr_demo_mode())
        self.assertFalse(payments.khqr_is_available())
        with self.assertRaises(payments.KhqrConfigurationError):
            payments.create_khqr_payment(
                amount=Decimal("12.50"), currency="USD", reference="ENS-DEMO-PROD"
            )

    @override_settings(
        BAKONG_DEV_TOKEN="",
        BAKONG_ACCOUNT_ID="",
        KHQR_DEMO_MODE=True,
        KHQR_DEMO_ACCOUNT_ID="enstore@demo",
        KHQR_DEMO_QR_PAYLOAD="",
    )
    def test_demo_mode_generates_local_qr_without_credentials(self):
        from main import payments

        self.assertFalse(payments.khqr_is_configured())
        self.assertTrue(payments.khqr_demo_mode())
        self.assertTrue(payments.khqr_is_available())
        qr, md5 = payments.create_khqr_payment(
            amount=Decimal("12.50"), currency="USD", reference="ENS-DEMO-001"
        )
        self.assertTrue(qr.startswith("000201"))
        self.assertEqual(len(md5), 32)
        self.assertRegex(md5, r"^[0-9a-f]{32}$")

    @override_settings(
        BAKONG_DEV_TOKEN="",
        BAKONG_ACCOUNT_ID="",
        KHQR_DEMO_MODE=True,
        KHQR_DEMO_ACCOUNT_ID="EN SOKUN",
        KHQR_DEMO_QR_PAYLOAD="000201010211REAL-QR-PAYLOAD",
    )
    def test_demo_mode_uses_configured_real_qr_payload(self):
        from main import payments

        qr, md5 = payments.create_khqr_payment(
            amount=Decimal("12.50"), currency="USD", reference="ENS-DEMO-002"
        )
        self.assertEqual(qr, "000201010211REAL-QR-PAYLOAD")
        self.assertEqual(len(md5), 32)
        self.assertRegex(md5, r"^[0-9a-f]{32}$")

        # A static payload must still produce a unique md5 per payment.
        qr2, md5_2 = payments.create_khqr_payment(
            amount=Decimal("12.50"), currency="USD", reference="ENS-DEMO-003"
        )
        self.assertEqual(qr2, qr)
        self.assertNotEqual(md5_2, md5)
