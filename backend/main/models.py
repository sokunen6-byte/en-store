"""
EnStore Database Models (PostgreSQL)

Core tables for the store:
- Catalog: Product, ProductImage (with auto thumbnails), ProductTag (categories)
- Storefront curation: FeaturedGalleryProduct (max 10), LandingFeaturedProduct (max 12)
- Users & Addresses: User (email login), Address (billing/shipping)
- Shopping Cart: Basket (Open=10, Submitted=20) & BasketLine
- Orders & Fulfillment: Order (New=10, Paid=20, Done=30) & OrderLine (PROTECTed on Product)
- Social Proof: ProductReview (1-5 stars, verified_purchase flag)
"""

from django.db import models, transaction
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.core.exceptions import ValidationError
from django.core.validators import MaxValueValidator, MinValueValidator
from django.utils import timezone
import logging
from . import exceptions

logger = logging.getLogger(__name__)
class ActiveManager(models.Manager):
    def active(self):
        return self.filter(active=True)

class Product(models.Model):
    name = models.CharField(max_length=128)
    description = models.TextField(blank=True)
    price = models.DecimalField(max_digits=10, decimal_places=2)
    slug = models.SlugField(max_length=128)
    active = models.BooleanField(default=True)
    in_stock = models.BooleanField(default=True)
    date_updated = models.DateTimeField(auto_now=True)
    tags = models.ManyToManyField("ProductTag", blank=True)
    objects = ActiveManager()

    def __str__(self):
        return self.name

class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    image = models.ImageField(upload_to="product-images")
    thumbnail = models.ImageField(upload_to="product-thumbnails", null=True)

class ProductTagManager(models.Manager):
    def get_by_natural_key(self, slug):
        return self.get(slug=slug)

class ProductTag(models.Model):
    products = models.ManyToManyField(Product, blank=True)
    name = models.CharField(max_length=128)
    slug = models.SlugField(max_length=128)
    description = models.TextField(blank=True)
    active = models.BooleanField(default=True)
    objects = ProductTagManager()

    def __str__(self):
        return self.name

    def natural_key(self):
        return (self.slug,)

# --- Lesson 5: Pages 7, 8, 9 - Custom User Manager ---
class UserManager(BaseUserManager):
    use_in_migrations = True

    def _create_user(self, email, password, **extra_fields):
        if not email:
            raise ValueError("The given email must be set")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_user(self, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", False)
        extra_fields.setdefault("is_superuser", False)
        return self._create_user(email, password, **extra_fields)

    def create_superuser(self, email, password, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        if not extra_fields["is_staff"]:
            raise ValueError("Superuser must have is_staff=True.")
        if not extra_fields["is_superuser"]:
            raise ValueError("Superuser must have is_superuser=True.")
        return self._create_user(email, password, **extra_fields)

# --- Lesson 5: Page 10 - Custom User Model ---
class User(AbstractUser):
    username = None  # Remove username field
    email = models.EmailField("email address", unique=True)  # Email is unique identifier
    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = []
    objects = UserManager()
# --- Pages 50 & 51: Address Model ---
class Address(models.Model):
    SUPPORTED_COUNTRIES = (
        ("cam", "Cambodia"),
        ("uk", "United Kingdom"),
        ("us", "United States of America"),
    )
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    name = models.CharField(max_length=60)
    address1 = models.CharField("Address line 1", max_length=60)
    address2 = models.CharField("Address line 2", max_length=60, blank=True)
    zip_code = models.CharField("ZIP / Postal code", max_length=12)
    city = models.CharField(max_length=60)
    country = models.CharField(max_length=3, choices=SUPPORTED_COUNTRIES)

    def __str__(self):
        return ", ".join(
            [
                self.name,
                self.address1,
                self.address2,
                self.zip_code,
                self.city,
                self.country,
            ]
        )
# --- Pages 66 & 67: Basket Model ---
class Basket(models.Model):
    OPEN = 10
    SUBMITTED = 20
    STATUSES = ((OPEN, "Open"), (SUBMITTED, "Submitted"))

    user = models.ForeignKey(
        User, on_delete=models.CASCADE, blank=True, null=True
    )
    status = models.IntegerField(choices=STATUSES, default=OPEN)

    def is_empty(self):
        return not self.basketline_set.exists()

    def count(self):
        return sum(i.quantity for i in self.basketline_set.all())

    # --- Pages 104 - 106: create_order method ---
    def create_order(self, billing_address, shipping_address):
        if not self.user:
            raise exceptions.BasketException(
                "Cannot create order without user"
            )

        with transaction.atomic():
            locked_basket = Basket.objects.select_for_update().get(pk=self.pk)
            if locked_basket.status != Basket.OPEN:
                raise exceptions.BasketException("Basket has already been submitted")

            basket_lines = list(
                locked_basket.basketline_set.select_related("product").all()
            )
            if not basket_lines:
                raise exceptions.BasketException("Cannot create order from an empty basket")

            for line in basket_lines:
                if not line.product.active or not line.product.in_stock:
                    raise exceptions.BasketException(
                        f'"{line.product.name}" is currently unavailable or out of stock'
                    )

            logger.info(
                "Creating order for basket_id=%d, shipping_address_id=%d, billing_address_id=%d",
                locked_basket.id,
                shipping_address.id,
                billing_address.id,
            )

            order_data = {
                "user": locked_basket.user,
                "billing_name": billing_address.name,
                "billing_address1": billing_address.address1,
                "billing_address2": billing_address.address2,
                "billing_zip_code": billing_address.zip_code,
                "billing_city": billing_address.city,
                "billing_country": billing_address.country,
                "shipping_name": shipping_address.name,
                "shipping_address1": shipping_address.address1,
                "shipping_address2": shipping_address.address2,
                "shipping_zip_code": shipping_address.zip_code,
                "shipping_city": shipping_address.city,
                "shipping_country": shipping_address.country,
            }

            order = Order.objects.create(**order_data)
            order_lines = [
                OrderLine(
                    order=order,
                    product=line.product,
                    unit_price=line.product.price,
                )
                for line in basket_lines
                for _ in range(line.quantity)
            ]
            OrderLine.objects.bulk_create(order_lines)

            logger.info(
                "Created order with id=%d and lines_count=%d",
                order.id,
                len(order_lines),
            )

            locked_basket.status = Basket.SUBMITTED
            locked_basket.save(update_fields=["status"])
            self.status = Basket.SUBMITTED
            return order


# --- Page 68: BasketLine Model ---
class BasketLine(models.Model):
    basket = models.ForeignKey(Basket, on_delete=models.CASCADE)
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity = models.PositiveIntegerField(
        default=1, validators=[MinValueValidator(1)]
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["basket", "product"],
                name="unique_basket_product",
            )
        ]

# --- Pages 101 & 102: Order Model ---
class Order(models.Model):
    NEW = 10
    PAID = 20
    DONE = 30
    STATUSES = ((NEW, "New"), (PAID, "Paid"), (DONE, "Done"))

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    status = models.IntegerField(choices=STATUSES, default=NEW)

    # Billing Address Fields
    billing_name = models.CharField(max_length=60)
    billing_address1 = models.CharField(max_length=60)
    billing_address2 = models.CharField(max_length=60, blank=True)
    billing_zip_code = models.CharField(max_length=12)
    billing_city = models.CharField(max_length=60)
    billing_country = models.CharField(max_length=3)

    # Shipping Address Fields
    shipping_name = models.CharField(max_length=60)
    shipping_address1 = models.CharField(max_length=60)
    shipping_address2 = models.CharField(max_length=60, blank=True)
    shipping_zip_code = models.CharField(max_length=12)
    shipping_city = models.CharField(max_length=60)
    shipping_country = models.CharField(max_length=3)

    # Timestamps
    date_updated = models.DateTimeField(auto_now=True)
    date_added = models.DateTimeField(auto_now_add=True)


# --- Page 103: OrderLine Model ---
class FeaturedGalleryProduct(models.Model):
    """Through model that lets admin choose products for the gallery and set display order (max 10)."""
    MAX_ITEMS = 10

    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="gallery_entries"
    )
    order = models.PositiveIntegerField(default=0, help_text="Display order (lower = shown first)")

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "Gallery Product"
        verbose_name_plural = "Gallery Products"

    def clean(self):
        qs = FeaturedGalleryProduct.objects.all()
        if self.pk:
            qs = qs.exclude(pk=self.pk)
        if self.product_id and qs.filter(product_id=self.product_id).exists():
            raise ValidationError(
                {"product": f'"{self.product.name}" is already In Appearing in Gallery Products.'}
            )
        if qs.count() >= self.MAX_ITEMS:
            raise ValidationError(
                f"Maximum {self.MAX_ITEMS} products allowed in Gallery Products."
            )

    def __str__(self):
        return f"#{self.order} — {self.product.name}"


class LandingFeaturedProduct(models.Model):
    """Admin-selected products shown on the homepage landing grid (max 12)."""
    MAX_ITEMS = 12

    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="landing_featured_entries"
    )
    order = models.PositiveIntegerField(
        default=0, help_text="Display order (lower = shown first)"
    )

    class Meta:
        ordering = ["order", "id"]
        verbose_name = "Product in Landing page"
        verbose_name_plural = "Products in Landing page"

    def clean(self):
        qs = LandingFeaturedProduct.objects.all()
        if self.pk:
            qs = qs.exclude(pk=self.pk)
        if self.product_id and qs.filter(product_id=self.product_id).exists():
            raise ValidationError(
                {"product": f'"{self.product.name}" is already In Appearing in Products in Landing page.'}
            )
        if qs.count() >= self.MAX_ITEMS:
            raise ValidationError(
                f"Maximum {self.MAX_ITEMS} products allowed in Products in Landing page."
            )

    def __str__(self):
        return f"#{self.order} — {self.product.name}"


def get_homepage_appearing_product_ids():
    """Return (gallery_ids, landing_ids) currently appearing on the storefront home page."""
    gallery_qs = (
        FeaturedGalleryProduct.objects.select_related("product")
        .prefetch_related("product__productimage_set")
        .order_by("order", "id")
    )
    gallery_entries = list(gallery_qs)
    if gallery_entries:
        gallery_ids = set(
            [
                entry.product_id
                for entry in gallery_entries
                if entry.product.active and bool(entry.product.productimage_set.all())
            ][: FeaturedGalleryProduct.MAX_ITEMS]
        )
    else:
        gallery_ids = set(
            Product.objects.active()
            .filter(productimage__isnull=False)
            .distinct()
            .order_by("name")
            .values_list("id", flat=True)[: FeaturedGalleryProduct.MAX_ITEMS]
        )

    landing_entries = list(
        LandingFeaturedProduct.objects.select_related("product").order_by("order", "id")
    )
    if landing_entries:
        landing_ids = set(
            [
                entry.product_id
                for entry in landing_entries
                if entry.product.active
            ][: LandingFeaturedProduct.MAX_ITEMS]
        )
    else:
        landing_ids = set(
            Product.objects.active()
            .order_by("name")
            .values_list("id", flat=True)[: LandingFeaturedProduct.MAX_ITEMS]
        )

    return gallery_ids, landing_ids


class OrderLine(models.Model):
    NEW = 10
    PROCESSING = 20
    SENT = 30
    CANCELLED = 40
    STATUSES = (
        (NEW, "New"),
        (PROCESSING, "Processing"),
        (SENT, "Sent"),
        (CANCELLED, "Cancelled"),
    )

    order = models.ForeignKey(
        Order, on_delete=models.CASCADE, related_name="lines"
    )
    product = models.ForeignKey(
        Product, on_delete=models.PROTECT
    )
    unit_price = models.DecimalField(
        max_digits=10, decimal_places=2, null=True, blank=True
    )
    status = models.IntegerField(choices=STATUSES, default=NEW)

    def __str__(self):
        customer = self.order.shipping_name or self.order.user.email
        return f"#ORD-{self.order_id:04d} · {self.product.name} ({customer})"


class ProductReview(models.Model):
    product = models.ForeignKey(
        Product, on_delete=models.CASCADE, related_name="reviews"
    )
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="reviews"
    )
    rating = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    title = models.CharField(max_length=120, blank=True)
    comment = models.TextField(max_length=2000)
    verified_purchase = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["product", "user"],
                name="unique_product_user_review",
            )
        ]

    def __str__(self):
        return f"{self.product.name} ({self.rating}/5) by {self.user.email}"


class ContactMessage(models.Model):
    """Customer inquiry submitted from the public contact page."""

    name = models.CharField(max_length=120)
    email = models.EmailField()
    message = models.TextField(max_length=5000)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Contact message"
        verbose_name_plural = "Contact messages"

    def __str__(self):
        return f"{self.name} <{self.email}>"


class PaymentIntent(models.Model):
    """Tracked Bakong KHQR payment session linked to the user's open basket."""

    PENDING = "pending"
    PAID = "paid"
    EXPIRED = "expired"
    FAILED = "failed"
    STATUSES = (
        (PENDING, "Pending"),
        (PAID, "Paid"),
        (EXPIRED, "Expired"),
        (FAILED, "Failed"),
    )

    reference = models.CharField(max_length=40, unique=True)
    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="payment_intents"
    )
    basket = models.ForeignKey(
        Basket, on_delete=models.PROTECT, related_name="payment_intents"
    )
    billing_address = models.ForeignKey(
        Address, on_delete=models.PROTECT, related_name="billing_payment_intents"
    )
    shipping_address = models.ForeignKey(
        Address, on_delete=models.PROTECT, related_name="shipping_payment_intents"
    )
    order = models.OneToOneField(
        Order,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="payment_intent",
    )
    provider = models.CharField(max_length=20, default="bakong_khqr")
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    currency = models.CharField(max_length=3, default="USD")
    md5 = models.CharField(max_length=32, unique=True)
    qr_payload = models.TextField()
    status = models.CharField(
        max_length=12, choices=STATUSES, default=PENDING, db_index=True
    )
    bakong_response = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    expires_at = models.DateTimeField()
    paid_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "status", "expires_at"]),
        ]

    def __str__(self):
        return f"{self.reference} · {self.amount} {self.currency} ({self.status})"

    @property
    def is_expired(self):
        return self.expires_at <= timezone.now()
