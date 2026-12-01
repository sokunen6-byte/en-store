from rest_framework import serializers
from django.contrib.auth import get_user_model
from main import models

User = get_user_model()


# ── Auth & User Serializers ───────────────────────────────────

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)

    class Meta:
        model = User
        fields = ("id", "email", "first_name", "last_name", "password")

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
        )

    def get_images(self, obj):
        imgs = sorted(obj.productimage_set.all(), key=lambda item: item.id)
        return ProductImageSerializer(imgs, many=True, context=self.context).data


# ── Gallery & Hero Serializers ────────────────────────────────

class FeaturedGallerySerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)

    class Meta:
        model = models.FeaturedGalleryProduct
        fields = ("order", "product")


class HeroFeaturedSerializer(serializers.ModelSerializer):
    product = ProductSerializer(read_only=True)

    class Meta:
        model = models.HeroFeaturedProduct
        fields = ("id", "order", "badge", "product")


# ── Basket (Cart) Serializers ─────────────────────────────────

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
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = models.OrderLine
        fields = ("id", "product", "status", "status_display")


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
