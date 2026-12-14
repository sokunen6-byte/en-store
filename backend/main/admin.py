import os
from django.contrib import admin
from django.contrib.admin.views.main import ChangeList
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.db.models import Min
from django.urls import reverse
from django.utils.html import format_html, format_html_join
from . import models


class NumberedChangeList(ChangeList):
    """Annotate each displayed changelist row with its 1-based row number."""

    def get_results(self, request):
        super().get_results(request)
        start = (self.page_num - 1) * self.list_per_page
        for idx, obj in enumerate(self.result_list, start=1):
            obj._row_no = start + idx


def _render_admin_thumb(image_field, fallback_field=None, size=52):
    """Render a compact, bordered square thumbnail for Django Admin list rows."""
    target = image_field or fallback_field
    if not target:
        return "—"
    try:
        url = target.url
    except ValueError:
        return "—"
    return format_html(
        '<img src="{}" style="height:{}px;width:{}px;object-fit:contain;background:#ffffff;'
        'border:1px solid rgba(148,163,184,0.35);border-radius:8px;padding:3px;'
        'box-shadow:0 1px 3px rgba(0,0,0,0.08);display:block;" />',
        url,
        size,
        size,
    )


def _render_edit_btn(url_name, pk):
    """Render a consistent Edit action pill button in Django Admin tables."""
    url = reverse(url_name, args=[pk])
    return format_html(
        '<a href="{}" style="display:inline-block;padding:4px 12px;background:#2563eb;'
        'color:#ffffff;border-radius:5px;font-weight:600;font-size:12px;'
        'text-decoration:none;white-space:nowrap;">Edit ✎</a>',
        url,
    )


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

class ProductImageInline(admin.TabularInline):
    model = models.ProductImage
    extra = 1
    fields = ("preview_tag", "image")
    readonly_fields = ("preview_tag",)
    ordering = ("id",)

    def preview_tag(self, obj):
        return _render_admin_thumb(obj.thumbnail, obj.image, size=52)
    preview_tag.short_description = "Preview"


class ProductAdmin(admin.ModelAdmin):
    list_display = (
        "row_number",
        "primary_thumbnail",
        "name",
        "price",
        "image_count",
        "in_stock",
        "active",
        "date_updated",
    )
    list_display_links = ("primary_thumbnail", "name")
    list_filter = ("active", "in_stock", "date_updated")
    list_editable = ("in_stock", "active")
    search_fields = ("name", "description")
    prepopulated_fields = {"slug": ("name",)}
    autocomplete_fields = ("tags",)
    inlines = (ProductImageInline,)

    def get_changelist(self, request, **kwargs):
        return NumberedChangeList

    def row_number(self, obj):
        return format_html(
            '<span style="font-weight:700;color:var(--body-quiet-color,#64748b);'
            'font-variant-numeric:tabular-nums;">{}</span>',
            getattr(obj, "_row_no", "—"),
        )
    row_number.short_description = "No."

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related("productimage_set")

    def primary_thumbnail(self, obj):
        img = sorted(obj.productimage_set.all(), key=lambda i: i.id)[:1]
        if img:
            return _render_admin_thumb(img[0].thumbnail, img[0].image, size=44)
        return "—"
    primary_thumbnail.short_description = "Image"

    def image_count(self, obj):
        count = obj.productimage_set.count()
        return format_html(
            '<span style="display:inline-block;padding:2px 8px;border-radius:999px;'
            'background:rgba(148,163,184,0.16);font-size:11px;font-weight:600;">{} {}</span>',
            count,
            "photo" if count == 1 else "photos",
        )
    image_count.short_description = "Photos"

admin.site.register(models.Product, ProductAdmin)

class ProductTagAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    list_filter = ("active",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}

admin.site.register(models.ProductTag, ProductTagAdmin)

class ProductImageAdmin(admin.ModelAdmin):
    list_display = (
        "main_image_tag",
        "gallery_grid_tag",
        "product_summary",
    )
    list_display_links = ("main_image_tag",)
    search_fields = ("product__name", "image")
    ordering = ("product__name", "id")
    list_per_page = 20
    autocomplete_fields = ("product",)
    readonly_fields = ("image_preview", "thumbnail")
    fields = ("product", "image", "image_preview", "thumbnail")

    def get_queryset(self, request):
        qs = (
            super()
            .get_queryset(request)
            .select_related("product")
            .prefetch_related("product__productimage_set")
        )
        resolver = getattr(request, "resolver_match", None)
        is_changelist = resolver and resolver.url_name == "main_productimage_changelist"
        if is_changelist and not request.GET.get("flat"):
            first_ids = (
                models.ProductImage.objects.values("product_id")
                .annotate(first_id=Min("id"))
                .values_list("first_id", flat=True)
            )
            qs = qs.filter(id__in=first_ids)
        return qs

    def get_changeform_initial_data(self, request):
        initial = super().get_changeform_initial_data(request)
        product_id = request.GET.get("product")
        if product_id:
            initial["product"] = product_id
        return initial

    def main_image_tag(self, obj):
        return _render_admin_thumb(obj.thumbnail, obj.image, size=132)
    main_image_tag.short_description = "Main Image"

    def gallery_grid_tag(self, obj):
        images = sorted(obj.product.productimage_set.all(), key=lambda i: i.id)
        tiles = []
        for idx, item in enumerate(images, 1):
            target = item.thumbnail or item.image
            if not target:
                continue
            try:
                src = target.url
            except ValueError:
                continue
            edit_url = reverse("admin:main_productimage_change", args=[item.pk])
            file_label = os.path.basename(item.image.name) if item.image else f"Image #{item.pk}"
            tiles.append((
                edit_url,
                f"Edit #{idx}: {file_label}",
                src,
                idx,
            ))

        tiles_html = format_html_join(
            "",
            '<a href="{}" title="{}" style="position:relative;display:flex;align-items:center;'
            'justify-content:center;width:54px;height:54px;border-radius:8px;background:#ffffff;'
            'border:1px solid rgba(148,163,184,0.4);padding:3px;text-decoration:none;'
            'box-shadow:0 1px 2px rgba(0,0,0,0.06);overflow:hidden;">'
            '<img src="{}" style="max-width:100%;max-height:100%;object-fit:contain;display:block;" />'
            '<span style="position:absolute;bottom:2px;right:3px;font-size:9px;font-weight:700;'
            'color:#475569;background:rgba(255,255,255,0.88);padding:0 3px;border-radius:3px;">{}</span>'
            "</a>",
            tiles,
        )

        add_url = f"{reverse('admin:main_productimage_add')}?product={obj.product_id}"
        add_tile = format_html(
            '<a href="{}" title="Add another image to {}" style="display:flex;align-items:center;'
            'justify-content:center;width:54px;height:54px;border-radius:8px;'
            'border:1.5px dashed rgba(148,163,184,0.65);color:#64748b;font-size:18px;'
            'font-weight:700;text-decoration:none;background:rgba(148,163,184,0.08);">+</a>',
            add_url,
            obj.product.name,
        )

        return format_html(
            '<div style="display:grid;grid-template-columns:repeat(4,54px);gap:8px;align-items:center;">'
            "{}{}</div>",
            tiles_html,
            add_tile,
        )
    gallery_grid_tag.short_description = "Angles / Images (Click to edit)"

    def product_summary(self, obj):
        count = obj.product.productimage_set.count()
        product_url = reverse("admin:main_product_change", args=[obj.product_id])
        return format_html(
            '<div style="display:flex;flex-direction:column;gap:6px;">'
            '<a href="{}" style="font-size:13px;font-weight:700;text-decoration:none;">{}</a>'
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
            '<span style="display:inline-block;padding:2px 8px;border-radius:999px;'
            'background:rgba(148,163,184,0.16);font-size:11px;font-weight:600;">{} {}</span>'
            '<span style="font-size:11px;opacity:0.75;">${}</span>'
            '<a href="{}" style="display:inline-block;padding:3px 10px;background:#2563eb;'
            'color:#ffffff;border-radius:5px;font-weight:600;font-size:11px;'
            'text-decoration:none;">Manage all →</a>'
            "</div></div>",
            product_url,
            obj.product.name,
            count,
            "photo" if count == 1 else "photos",
            obj.product.price,
            product_url,
        )
    product_summary.short_description = "Product"
    product_summary.admin_order_field = "product__name"

    def image_preview(self, obj):
        if obj.pk and obj.image:
            try:
                dims = f"{obj.image.width} × {obj.image.height} px"
            except Exception:
                dims = ""
            return format_html(
                '<div style="margin-top:4px;">'
                '<img src="{}" style="max-height:220px;max-width:100%;object-fit:contain;'
                'background:#ffffff;border:1px solid rgba(148,163,184,0.35);border-radius:10px;'
                'padding:6px;box-shadow:0 2px 10px rgba(0,0,0,0.08);" />'
                '<p style="margin-top:6px;font-size:12px;opacity:0.75;">{} {}</p>'
                "</div>",
                obj.image.url,
                os.path.basename(obj.image.name),
                f"({dims})" if dims else "",
            )
        return "Upload an image and save to see preview"
    image_preview.short_description = "Preview"

admin.site.register(models.ProductImage, ProductImageAdmin)


# ── Shared Base for Featured Product Admins ──────────────────

class BaseFeaturedProductAdmin(admin.ModelAdmin):
    search_fields = ("product__name",)
    ordering = ("order", "id")
    autocomplete_fields = ("product",)
    readonly_fields = ("product_preview",)
    edit_url_name = ""

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("product")
            .prefetch_related("product__productimage_set")
        )

    def product_thumbnail(self, obj):
        imgs = sorted(obj.product.productimage_set.all(), key=lambda i: i.id)
        if imgs:
            return _render_admin_thumb(imgs[0].thumbnail, imgs[0].image, size=44)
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
            imgs = sorted(obj.product.productimage_set.all(), key=lambda i: i.id)
            if imgs and imgs[0].image:
                return format_html(
                    '<div style="margin-top: 4px;"><img src="{}" style="max-height: 140px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.15);" /><p style="margin-top: 6px; font-weight: 700; color: #16a34a; font-size: 15px;">${}</p></div>',
                    imgs[0].image.url,
                    obj.product.price,
                )
        return "Save to see product image preview"
    product_preview.short_description = "Product Preview"

    def edit_action(self, obj):
        return _render_edit_btn(self.edit_url_name, obj.pk)
    edit_action.short_description = "Action"


# ── Featured Gallery Admin ────────────────────────────────────

@admin.register(models.FeaturedGalleryProduct)
class FeaturedGalleryProductAdmin(BaseFeaturedProductAdmin):
    list_display = ("order", "product_thumbnail", "product_name", "product_price", "edit_action")
    list_display_links = ("product_thumbnail", "product_name")
    list_editable = ("order",)
    fields = ("product", "product_preview", "order")
    edit_url_name = "admin:main_featuredgalleryproduct_change"

    def changelist_view(self, request, extra_context=None):
        extra_context = {
            **(extra_context or {}),
            "title": "Select Gallery Product to change ( Animation <-- )",
        }
        return super().changelist_view(request, extra_context=extra_context)


# ── Hero Featured Products Admin (Animated Cards in Hero) ─────

@admin.register(models.HeroFeaturedProduct)
class HeroFeaturedProductAdmin(BaseFeaturedProductAdmin):
    list_display = ("order", "product_thumbnail", "product_name", "badge", "product_price", "edit_action")
    list_display_links = ("product_thumbnail", "product_name")
    list_editable = ("order", "badge")
    search_fields = ("product__name", "badge")
    fields = ("product", "product_preview", "order", "badge")
    edit_url_name = "admin:main_herofeaturedproduct_change"


# ── Products in Landing Page Admin (Max 12) ───────────────────

@admin.register(models.LandingFeaturedProduct)
class LandingFeaturedProductAdmin(BaseFeaturedProductAdmin):
    list_display = ("row_number", "order", "product_thumbnail", "product_name", "product_price", "product_active", "edit_action")
    list_display_links = ("product_thumbnail", "product_name")
    list_editable = ("order",)
    fields = ("product", "product_preview", "order")
    edit_url_name = "admin:main_landingfeaturedproduct_change"

    def get_changelist(self, request, **kwargs):
        return NumberedChangeList

    def row_number(self, obj):
        return format_html(
            '<span style="font-weight:700;color:var(--body-quiet-color,#64748b);'
            'font-variant-numeric:tabular-nums;">{}</span>',
            getattr(obj, "_row_no", "—"),
        )
    row_number.short_description = "No."

    def product_active(self, obj):
        if obj.product.active:
            return format_html('<span style="color:#16a34a;font-weight:700;">Active</span>')
        return format_html('<span style="color:#dc2626;font-weight:700;">Hidden</span>')
    product_active.short_description = "Store Status"

    def has_add_permission(self, request):
        if models.LandingFeaturedProduct.objects.count() >= models.LandingFeaturedProduct.MAX_ITEMS:
            return False
        return super().has_add_permission(request)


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
