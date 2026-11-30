from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.urls import reverse
from django.utils.html import format_html
from . import models


# --- Lesson 5: Pages 12 & 13 - Custom User Admin ---
@admin.register(models.User)
class UserAdmin(DjangoUserAdmin):
    fieldsets = (
        (None, {"fields": ("email", "password")}),
        ("Personal info", {"fields": ("first_name", "last_name")}),
        (
            "Permissions",
            {
                "fields": (
                    "is_active",
                    "is_staff",
                    "is_superuser",
                    "groups",
                    "user_permissions",
                )
            },
        ),
        ("Important dates", {"fields": ("last_login", "date_joined")}),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": ("email", "password1", "password2"),
            },
        ),
    )
    list_display = ("email", "first_name", "last_name", "is_staff")
    search_fields = ("email", "first_name", "last_name")
    ordering = ("email",)

class ProductAdmin(admin.ModelAdmin):
    list_display = ("name", "price", "in_stock", "active", "date_updated")
    list_filter = ("active", "in_stock", "date_updated")
    list_editable = ("in_stock", "active")
    search_fields = ("name", "description")
    prepopulated_fields = {"slug": ("name",)}
    autocomplete_fields = ("tags",)

admin.site.register(models.Product, ProductAdmin)

class ProductTagAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    list_filter = ("active",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}

admin.site.register(models.ProductTag, ProductTagAdmin)

class ProductImageAdmin(admin.ModelAdmin):
    list_display = ("thumbnail_tag", "product_name")
    readonly_fields = ("thumbnail",)
    search_fields = ("product__name",)

    def thumbnail_tag(self, obj):
        if obj.thumbnail:
            return format_html('<img src="%s"/>' % obj.thumbnail.url)
        return "-"

    thumbnail_tag.short_description = "Thumbnail"

    def product_name(self, obj):
        return obj.product.name

admin.site.register(models.ProductImage, ProductImageAdmin)


# ── Featured Gallery Admin ────────────────────────────────────

@admin.register(models.FeaturedGalleryProduct)
class FeaturedGalleryProductAdmin(admin.ModelAdmin):
    list_display = ("order", "product_thumbnail", "product_name", "product_price", "edit_action")
    list_display_links = ("product_thumbnail", "product_name")
    list_editable = ("order",)
    search_fields = ("product__name",)
    ordering = ("order", "id")
    autocomplete_fields = ("product",)
    readonly_fields = ("product_preview",)
    fields = ("product", "product_preview", "order")

    def product_thumbnail(self, obj):
        img = obj.product.productimage_set.first()
        if img and img.thumbnail:
            return format_html('<img src="{}" style="height:44px;width:44px;object-fit:cover;border-radius:6px;" />', img.thumbnail.url)
        elif img and img.image:
            return format_html('<img src="{}" style="height:44px;width:44px;object-fit:cover;border-radius:6px;" />', img.image.url)
        return "—"
    product_thumbnail.short_description = "Image"

    def product_name(self, obj):
        return obj.product.name
    product_name.short_description = "Product"
    product_name.admin_order_field = "product__name"

    def product_price(self, obj):
        return f"${obj.product.price}"
    product_price.short_description = "Price"

    def product_preview(self, obj):
        if obj.pk and obj.product:
            img = obj.product.productimage_set.first()
            if img and img.image:
                return format_html(
                    '<div style="margin-top: 4px;"><img src="{}" style="max-height: 140px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15);" /><p style="margin-top: 6px; font-weight: 700; color: #16a34a; font-size: 15px;">${}</p></div>',
                    img.image.url,
                    obj.product.price,
                )
        return "Save to see product image preview"
    product_preview.short_description = "Product Preview"

    def edit_action(self, obj):
        url = reverse("admin:main_featuredgalleryproduct_change", args=[obj.pk])
        return format_html(
            '<a href="{}" style="display:inline-block; padding: 4px 12px; background: #2563eb; color: #ffffff; border-radius: 4px; font-weight: 600; font-size: 12px; text-decoration: none;">Edit ✎</a>',
            url
        )
    edit_action.short_description = "Action"


# ── Hero Featured Products Admin (Animated Cards in Hero) ─────

@admin.register(models.HeroFeaturedProduct)
class HeroFeaturedProductAdmin(admin.ModelAdmin):
    list_display = ("order", "product_thumbnail", "product_name", "badge", "product_price", "edit_action")
    list_display_links = ("product_thumbnail", "product_name")
    list_editable = ("order", "badge")
    search_fields = ("product__name", "badge")
    ordering = ("order", "id")
    autocomplete_fields = ("product",)
    readonly_fields = ("product_preview",)
    fields = ("product", "product_preview", "order", "badge")

    def product_thumbnail(self, obj):
        img = obj.product.productimage_set.first()
        if img and img.thumbnail:
            return format_html('<img src="{}" style="height:44px;width:44px;object-fit:cover;border-radius:6px;" />', img.thumbnail.url)
        elif img and img.image:
            return format_html('<img src="{}" style="height:44px;width:44px;object-fit:cover;border-radius:6px;" />', img.image.url)
        return "—"
    product_thumbnail.short_description = "Image"

    def product_name(self, obj):
        return obj.product.name
    product_name.short_description = "Product"
    product_name.admin_order_field = "product__name"

    def product_price(self, obj):
        return f"${obj.product.price}"
    product_price.short_description = "Price"

    def product_preview(self, obj):
        if obj.pk and obj.product:
            img = obj.product.productimage_set.first()
            if img and img.image:
                return format_html(
                    '<div style="margin-top: 4px;"><img src="{}" style="max-height: 140px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15);" /><p style="margin-top: 6px; font-weight: 700; color: #16a34a; font-size: 15px;">${}</p></div>',
                    img.image.url,
                    obj.product.price,
                )
        return "Save to see product image preview"
    product_preview.short_description = "Product Preview"

    def edit_action(self, obj):
        url = reverse("admin:main_herofeaturedproduct_change", args=[obj.pk])
        return format_html(
            '<a href="{}" style="display:inline-block; padding: 4px 12px; background: #2563eb; color: #ffffff; border-radius: 4px; font-weight: 600; font-size: 12px; text-decoration: none;">Edit ✎</a>',
            url
        )
    edit_action.short_description = "Action"


# --- Pages 124 & 125: Basket Admin with Inline Lines ---
class BasketLineInline(admin.TabularInline):
    model = models.BasketLine
    raw_id_fields = ("product",)


@admin.register(models.Basket)
class BasketAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "status", "count")
    list_editable = ("status",)
    list_filter = ("status",)
    inlines = (BasketLineInline,)


# --- Pages 125 - 127: Order Admin with Inline Lines & Fieldsets ---
class OrderLineInline(admin.TabularInline):
    model = models.OrderLine
    raw_id_fields = ("product",)


@admin.register(models.Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "status")
    list_editable = ("status",)
    list_filter = ("status", "shipping_country", "date_added")
    inlines = (OrderLineInline,)
    fieldsets = (
        (None, {"fields": ("user", "status")}),
        (
            "Billing info",
            {
                "fields": (
                    "billing_name",
                    "billing_address1",
                    "billing_address2",
                    "billing_zip_code",
                    "billing_city",
                    "billing_country",
                )
            },
        ),
        (
            "Shipping info",
            {
                "fields": (
                    "shipping_name",
                    "shipping_address1",
                    "shipping_address2",
                    "shipping_zip_code",
                    "shipping_city",
                    "shipping_country",
                )
            },
        ),
    )
