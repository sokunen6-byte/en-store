from datetime import timedelta
from PIL import Image, UnidentifiedImageError
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password as django_validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import Avg
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer, TokenObtainSerializer
from main import models

User = get_user_model()

MAX_UPLOAD_IMAGE_BYTES = 5 * 1024 * 1024  # 5 MB
ALLOWED_IMAGE_FORMATS = {"JPEG", "PNG", "WEBP"}


# ── Auth & User Serializers ───────────────────────────────────

class RememberMeTokenObtainPairSerializer(TokenObtainPairSerializer):
    remember_me = serializers.BooleanField(required=False, default=False)

    def validate(self, attrs):
        remember_me = attrs.pop("remember_me", False)
        data = TokenObtainSerializer.validate(self, attrs)
        refresh = self.get_token(self.user)
        if remember_me:
            refresh.set_exp(lifetime=timedelta(days=30))
        data["refresh"] = str(refresh)
        data["access"] = str(refresh.access_token)
        return data


class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "password")

    def validate_password(self, value):
        try:
            django_validate_password(value)
        except DjangoValidationError as exc:
            raise serializers.ValidationError(list(exc.messages))
        return value

    def create(self, validated_data):
        user = User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            first_name=validated_data.get("first_name", ""),
            last_name=validated_data.get("last_name", ""),
        )
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "is_staff")
        read_only_fields = ("id", "email", "is_staff")


# ── Category / Product Tags Serializers ───────────────────────

class ProductTagSerializer(serializers.ModelSerializer):
    class Meta:
        model = models.ProductTag
        fields = ("id", "name", "slug", "description", "active")


# ── Product Image & Product Serializers ───────────────────────

class ProductImageUploadSerializer(serializers.Serializer):
    image = serializers.ImageField()

    def validate_image(self, value):
        if value.size > MAX_UPLOAD_IMAGE_BYTES:
            raise serializers.ValidationError("Image file size must be 5 MB or less.")
        try:
            if hasattr(value, "seek"):
                value.seek(0)
            with Image.open(value) as img:
                fmt = (img.format or "").upper()
                if fmt not in ALLOWED_IMAGE_FORMATS:
                    raise serializers.ValidationError(
                        "Unsupported image format. Allowed formats: JPEG, PNG, WEBP."
                    )
                img.verify()
            if hasattr(value, "seek"):
                value.seek(0)
        except serializers.ValidationError:
            raise
        except (UnidentifiedImageError, Image.DecompressionBombError, OSError, ValueError):
            raise serializers.ValidationError("Upload a valid image file.")
        return value


class ProductImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()

    class Meta:
        model = models.ProductImage
        fields = ("id", "image", "thumbnail", "image_url", "thumbnail_url")

    def get_image_url(self, obj):
        if obj.image:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.image.url) if request else obj.image.url
        return None

    def get_thumbnail_url(self, obj):
        if obj.thumbnail:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.thumbnail.url) if request else obj.thumbnail.url
        return None


class ProductSerializer(serializers.ModelSerializer):
    tags = ProductTagSerializer(many=True, read_only=True)
    tag_ids = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=models.ProductTag.objects.all(),
        source="tags",
        write_only=True,
        required=False,
    )
    images = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()
    review_count = serializers.SerializerMethodField()

    class Meta:
        model = models.Product
        fields = (
            "id",
            "name",
            "description",
            "price",
            "slug",
            "active",
            "in_stock",
            "date_updated",
            "tags",
            "tag_ids",
            "images",
            "average_rating",
            "review_count",
        )

    def get_images(self, obj):
        imgs = sorted(obj.productimage_set.all(), key=lambda item: item.id)
        return ProductImageSerializer(imgs, many=True, context=self.context).data

    def get_average_rating(self, obj):
        if hasattr(obj, "_average_rating"):
            avg = obj._average_rating
        else:
            avg = obj.reviews.aggregate(avg=Avg("rating"))["avg"]
        return round(float(avg), 1) if avg is not None else 0.0

    def get_review_count(self, obj):
        if hasattr(obj, "_review_count"):
            return int(obj._review_count or 0)
        return obj.reviews.count()


# ── Product Review Serializers ────────────────────────────────

class ProductReviewSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    is_owner = serializers.SerializerMethodField()
    rating = serializers.IntegerField(min_value=1, max_value=5)
    title = serializers.CharField(
        max_length=120, required=False, allow_blank=True, default=""
    )
    comment = serializers.CharField(max_length=2000, allow_blank=False)

    class Meta:
        model = models.ProductReview
        fields = (
            "id",
            "product",
            "author_name",
            "is_owner",
            "rating",
            "title",
            "comment",
            "verified_purchase",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "product",
            "author_name",
            "is_owner",
            "verified_purchase",
            "created_at",
            "updated_at",
        )

    def validate_comment(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Review comment cannot be empty.")
        return cleaned

    def validate_title(self, value):
        return value.strip()

    def get_author_name(self, obj):
        full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        if full_name:
            return full_name
        email_prefix = (obj.user.email or "").split("@")[0].strip()
        return email_prefix or "Customer"

    def get_is_owner(self, obj):
        request = self.context.get("request")
        return bool(
            request
            and request.user.is_authenticated
            and obj.user_id == request.user.id
        )


# ── Gallery Serializers ───────────────────────────────────────

class FeaturedGallerySerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)

    class Meta:
        model = models.FeaturedGalleryProduct
        fields = ("order", "product")


# ── Basket (Cart) Serializers ─────────────────────────────────

class BasketAddItemSerializer(serializers.Serializer):
    product_id = serializers.IntegerField(min_value=1)
    quantity = serializers.IntegerField(min_value=1, max_value=99, default=1)


class BasketItemUpdateSerializer(serializers.Serializer):
    quantity = serializers.IntegerField(min_value=0, max_value=99)


class CheckoutSerializer(serializers.Serializer):
    billing_address_id = serializers.IntegerField(min_value=1)
    shipping_address_id = serializers.IntegerField(min_value=1)


class BasketLineSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    product_id = serializers.PrimaryKeyRelatedField(
        queryset=models.Product.objects.all(), source="product", write_only=True
    )

    class Meta:
        model = models.BasketLine
        fields = ("id", "product", "product_id", "quantity")


class BasketSerializer(serializers.ModelSerializer):
    lines = BasketLineSerializer(source="basketline_set", many=True, read_only=True)
    total_items = serializers.IntegerField(source="count", read_only=True)
    total_price = serializers.SerializerMethodField()

    class Meta:
        model = models.Basket
        fields = ("id", "status", "total_items", "total_price", "lines")

    def get_total_price(self, obj):
        return sum(
            line.product.price * line.quantity for line in obj.basketline_set.all()
        )


# ── Address Serializers ───────────────────────────────────────

class AddressSerializer(serializers.ModelSerializer):
    country_display = serializers.CharField(source="get_country_display", read_only=True)

    class Meta:
        model = models.Address
        fields = (
            "id",
            "name",
            "address1",
            "address2",
            "zip_code",
            "city",
            "country",
            "country_display",
        )


# ── Order Serializers ─────────────────────────────────────────

class OrderLineSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)
    unit_price = serializers.SerializerMethodField()
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = models.OrderLine
        fields = ("id", "product", "unit_price", "status", "status_display")

    def get_unit_price(self, obj):
        price = obj.unit_price if obj.unit_price is not None else obj.product.price
        return f"{price:.2f}"


class OrderSerializer(serializers.ModelSerializer):
    lines = OrderLineSerializer(many=True, read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = models.Order
        fields = (
            "id",
            "status",
            "status_display",
            "billing_name",
            "billing_address1",
            "billing_address2",
            "billing_zip_code",
            "billing_city",
            "billing_country",
            "shipping_name",
            "shipping_address1",
            "shipping_address2",
            "shipping_zip_code",
            "shipping_city",
            "shipping_country",
            "date_updated",
            "date_added",
            "lines",
        )


# ── Contact & Payment Serializers ─────────────────────────────

class ContactMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = models.ContactMessage
        fields = ("id", "name", "email", "message", "created_at")
        read_only_fields = ("id", "created_at")

    def validate_name(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Please enter your name.")
        return cleaned

    def validate_message(self, value):
        cleaned = value.strip()
        if not cleaned:
            raise serializers.ValidationError("Please enter a message.")
        return cleaned


class KhqrPaymentCreateSerializer(serializers.Serializer):
    billing_address_id = serializers.IntegerField(min_value=1)
    shipping_address_id = serializers.IntegerField(min_value=1)
