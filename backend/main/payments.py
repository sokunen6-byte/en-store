"""Bakong KHQR payment generation and verification helpers.

The checkout flow uses this module for two operations:

1. Generate a dynamic KHQR payload for a payment intent using the merchant's
   Bakong account configuration.
2. Ask Bakong whether the KHQR (identified by its MD5 checksum) has been paid
   and validate the returned transaction details before fulfilling an order.

Merchant credentials are configured through environment variables so they are
never embedded in the frontend bundle or committed to the repository.

When real credentials are absent and ``KHQR_DEMO_MODE`` is enabled, the module
generates a valid KHQR-format payload locally with a demo merchant account so
the checkout flow can be demonstrated without a Bakong account.
"""

from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
import hashlib
import logging
import re

from bakong_khqr import KHQR, KHQRConfig
from django.conf import settings

logger = logging.getLogger(__name__)

_MD5_RE = re.compile(r"^[0-9a-f]{32}$")


class KhqrError(Exception):
    """Base error for KHQR payment operations."""


class KhqrConfigurationError(KhqrError):
    """Raised when required Bakong merchant settings are missing."""


class KhqrGatewayError(KhqrError):
    """Raised when the Bakong API cannot be reached or rejects the request."""


def khqr_is_configured():
    """Return True when the minimum real Bakong merchant credentials are present."""
    return bool(
        str(getattr(settings, "BAKONG_DEV_TOKEN", "") or "").strip()
        and str(getattr(settings, "BAKONG_ACCOUNT_ID", "") or "").strip()
    )


def khqr_demo_mode():
    """Return True when local demo QR is enabled in a dev/test environment.

    Demo mode bypasses real Bakong verification, so it is refused whenever
    neither DEBUG nor TESTING is active (defense in depth on top of the
    startup guard in config/settings.py).
    """
    demo_allowed = bool(getattr(settings, "DEBUG", False)) or bool(
        getattr(settings, "TESTING", False)
    )
    return (
        not khqr_is_configured()
        and bool(getattr(settings, "KHQR_DEMO_MODE", False))
        and demo_allowed
    )


def khqr_is_available():
    """Return True when KHQR checkout can work (real or demo)."""
    return khqr_is_configured() or khqr_demo_mode()


def effective_khqr_account_id():
    """Return the receiving account shown in the QR / UI."""
    if khqr_is_configured():
        return str(settings.BAKONG_ACCOUNT_ID).strip()
    demo_account = str(
        getattr(settings, "KHQR_DEMO_ACCOUNT_ID", "enstore@demo") or "enstore@demo"
    ).strip()
    return demo_account or "enstore@demo"


def _get_khqr_client():
    if khqr_is_configured():
        config = KHQRConfig(
            token=str(settings.BAKONG_DEV_TOKEN).strip(),
            base_url=(
                str(getattr(settings, "BAKONG_API_BASE_URL", "") or "").strip()
                or None
            ),
        )
        return KHQR(config=config)
    if khqr_demo_mode():
        # Local (offline) KHQR generation path: no token and no relay base URL.
        return KHQR(config=KHQRConfig(token=None, base_url=None))
    raise KhqrConfigurationError(
        "KHQR payments are not configured on this server."
    )


def create_khqr_payment(*, amount, currency, reference, store_label="EnStore"):
    """Generate a dynamic KHQR payload and return ``(qr_payload, md5)``."""
    if khqr_demo_mode():
        static_payload = str(
            getattr(settings, "KHQR_DEMO_QR_PAYLOAD", "") or ""
        ).strip()
        if static_payload:
            # Show the merchant's real (static) KHQR payload in demo mode.
            # Mix in the per-payment reference so every intent gets a unique
            # md5; the payload itself is static, but ``PaymentIntent.md5`` is
            # unique and reusing it would break retries.
            md5 = hashlib.md5(
                f"{static_payload}:{reference}".encode("utf-8")
            ).hexdigest()
            return static_payload, md5

    client = _get_khqr_client()
    try:
        result = client.create_qr(
            account_id=effective_khqr_account_id(),
            merchant_name=str(
                getattr(settings, "BAKONG_MERCHANT_NAME", "EnStore") or "EnStore"
            ).strip(),
            merchant_city=str(
                getattr(settings, "BAKONG_MERCHANT_CITY", "Phnom Penh")
                or "Phnom Penh"
            ).strip(),
            amount=float(amount),
            currency=str(currency).upper(),
            bill_number=reference,
            store_label=store_label,
            phone_number=(
                str(getattr(settings, "BAKONG_PHONE_NUMBER", "") or "").strip()
                or None
            ),
        )
        qr_payload = str(result)
        md5 = getattr(result, "md5", None) or client.generate_md5(qr_payload)
    except Exception as exc:  # noqa: BLE001 - normalize SDK/network failures
        logger.exception("Failed to generate KHQR payment for reference=%s", reference)
        raise KhqrGatewayError(
            "Unable to generate a KHQR code right now. Please try again."
        ) from exc

    md5 = str(md5 or "").strip().lower()
    if not qr_payload or not _MD5_RE.match(md5):
        logger.error(
            "KHQR generator returned an invalid payload/md5 for reference=%s",
            reference,
        )
        raise KhqrGatewayError(
            "Unable to generate a valid KHQR code right now. Please try again."
        )

    return qr_payload, md5


def verify_khqr_payment(md5):
    """Return paid transaction data from Bakong, or ``None`` if unpaid."""
    client = _get_khqr_client()
    try:
        data = client.get_payment(md5)
    except Exception as exc:  # noqa: BLE001 - normalize SDK/network failures
        logger.warning("Bakong verification failed for md5=%s: %s", md5, exc)
        raise KhqrGatewayError(
            "Unable to reach the Bakong verification service right now."
        ) from exc

    if not data:
        return None
    if not isinstance(data, dict):
        logger.warning("Bakong returned an unexpected payload for md5=%s", md5)
        raise KhqrGatewayError("Bakong returned an invalid verification response.")
    return data


def validate_paid_transaction(data, *, expected_amount, expected_currency):
    """Validate that ``data`` pays our merchant the expected amount/currency.

    Matching is intentionally strict on merchant account and currency. An
    overpayment in the same currency is accepted; underpayments and payments
    to another merchant are never fulfilled.
    """
    if not isinstance(data, dict):
        return False

    expected_currency = str(expected_currency or "").upper()
    paid_currency = str(data.get("currency") or "").upper()
    if paid_currency != expected_currency:
        logger.warning(
            "KHQR currency mismatch: expected=%s paid=%s",
            expected_currency,
            paid_currency,
        )
        return False

    expected_account = effective_khqr_account_id().lower()
    paid_account = str(data.get("toAccountId") or "").strip().lower()
    if not expected_account or paid_account != expected_account:
        logger.warning(
            "KHQR merchant account mismatch: expected=%s paid=%s",
            expected_account,
            paid_account,
        )
        return False

    try:
        paid_amount = Decimal(str(data.get("amount"))).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )
        expected = Decimal(str(expected_amount)).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )
    except (InvalidOperation, TypeError, ValueError):
        logger.warning("KHQR returned an invalid amount: %r", data.get("amount"))
        return False

    if paid_amount < expected:
        logger.warning(
            "KHQR amount mismatch: expected=%s paid=%s", expected, paid_amount
        )
        return False

    return True
