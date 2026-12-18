"""
EnStore Django Admin Configuration (/admin/)

Customizes the back-office store control center:
- Numbered changelist rows, transparent thumbnails, and "In Appearing" home badges
- Custom search tree autocomplete ("Type to suggest") across admin models
- Order/Basket inline views, ProductTag counts, and protected-delete order lookup
"""

import os
import re
from django.contrib import admin
from django.contrib.admin.views.autocomplete import AutocompleteJsonView
from django.contrib.admin.views.main import ChangeList
from django.contrib.auth.admin import UserAdmin as DjangoUserAdmin
from django.db.models import Count, Min, Q
from django.urls import reverse
from django.utils.html import format_html, format_html_join
from . import models

admin.site.site_header = "EnStore Admin"
admin.site.site_title = "EnStore Admin"
admin.site.index_title = "Store Control Center"


class NumberedChangeList(ChangeList):
    """Annotate each displayed changelist row with its 1-based row number."""

    def get_results(self, request):
        super().get_results(request)
        start = (self.page_num - 1) * self.list_per_page
        for idx, obj in enumerate(self.result_list, start=1):
            obj._row_no = start + idx


class ProductChangeList(NumberedChangeList):
    """Annotate each Product row with whether it is currently appearing on the home page."""

    def get_results(self, request):
        super().get_results(request)
        gallery_ids, landing_ids = models.get_homepage_appearing_product_ids()
        for obj in self.result_list:
            obj._in_gallery = obj.id in gallery_ids
            obj._in_landing = obj.id in landing_ids


class GalleryFeaturedChangeList(NumberedChangeList):
    """Annotate each Gallery Product row with live storefront appearing state."""

    def get_results(self, request):
        super().get_results(request)
        gallery_ids, _ = models.get_homepage_appearing_product_ids()
        for obj in self.result_list:
            obj._is_appearing = obj.product_id in gallery_ids


class LandingFeaturedChangeList(NumberedChangeList):
    """Annotate each Landing Page Product row with live storefront appearing state."""

    def get_results(self, request):
        super().get_results(request)
        _, landing_ids = models.get_homepage_appearing_product_ids()
        for obj in self.result_list:
            obj._is_appearing = obj.product_id in landing_ids


class ProductAutocompleteJsonView(AutocompleteJsonView):
    """Mark and disable already-appearing products when picking Gallery or Landing products."""

    def get(self, request, *args, **kwargs):
        self._blocked_product_ids = set()
        self._current_slot_product_id = None

        model_name = (request.GET.get("model_name") or "").strip().lower()
        field_name = (request.GET.get("field_name") or "").strip().lower()
        if field_name == "product" and model_name in (
            "featuredgalleryproduct",
            "landingfeaturedproduct",
        ):
            model_cls = (
                models.FeaturedGalleryProduct
                if model_name == "featuredgalleryproduct"
                else models.LandingFeaturedProduct
            )
            source_pk = (request.GET.get("source_pk") or "").strip()
            if not source_pk.isdigit():
                referer = request.META.get("HTTP_REFERER") or ""
                match = re.search(rf"/admin/main/{model_name}/(\d+)/change/", referer)
                if match:
                    source_pk = match.group(1)

            qs = model_cls.objects.all()
            if source_pk.isdigit():
                current_entry = qs.filter(pk=int(source_pk)).first()
                if current_entry:
                    self._current_slot_product_id = current_entry.product_id
                qs = qs.exclude(pk=int(source_pk))

            self._blocked_product_ids = set(qs.values_list("product_id", flat=True))

        return super().get(request, *args, **kwargs)

    def get_queryset(self):
        qs = super().get_queryset()
        if qs.model is models.Product:
            qs = qs.prefetch_related("productimage_set")
        return qs

    def serialize_result(self, obj, to_field_name):
        base = super().serialize_result(obj, to_field_name)
        if isinstance(obj, models.Product):
            imgs = sorted(obj.productimage_set.all(), key=lambda i: i.id)
            thumb_url = None
            image_url = None
            if imgs:
                for attr_name in ("thumbnail", "image"):
                    field = getattr(imgs[0], attr_name, None)
                    if field:
                        try:
                            url = field.url
                        except ValueError:
                            url = None
                        if attr_name == "thumbnail":
                            thumb_url = url
                        else:
                            image_url = url
            base["thumbnail_url"] = thumb_url or image_url
            base["image_url"] = image_url or thumb_url
            base["price"] = f"{obj.price:.2f}"
            base["product_name"] = obj.name
            if obj.pk in self._blocked_product_ids:
                base["text"] = f"{obj.name} — In Appearing"
                base["disabled"] = True
            elif self._current_slot_product_id and obj.pk == self._current_slot_product_id:
                base["text"] = f"{obj.name} (In Appearing)"
        return base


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
        '<span class="enstore-thumb" style="height:{}px;width:{}px;">'
        '<img src="{}" alt="" loading="lazy" /></span>',
        size,
        size,
        url,
    )


def _render_edit_btn(url_name, pk):
    """Render a consistent Edit action pill button in Django Admin tables."""
    url = reverse(url_name, args=[pk])
    return format_html(
        '<a href="{}" class="enstore-btn-edit">Edit ✎</a>',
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
    list_display = ("email", "full_name", "role_badge", "is_active", "date_joined", "edit_action")
    list_filter = ("is_staff", "is_superuser", "is_active")
    search_fields = ("email", "first_name", "last_name")
    ordering = ("email",)

    def full_name(self, obj):
        name = f"{obj.first_name} {obj.last_name}".strip()
        return name or "—"
    full_name.short_description = "Name"

    def role_badge(self, obj):
        if obj.is_superuser:
            return format_html('<span class="enstore-pill enstore-pill--accent">Superuser</span>')
        if obj.is_staff:
            return format_html('<span class="enstore-pill enstore-pill--info">Staff</span>')
        return format_html('<span class="enstore-pill enstore-pill--neutral">Customer</span>')
    role_badge.short_description = "Role"

    def edit_action(self, obj):
        return _render_edit_btn("admin:main_user_change", obj.pk)
    edit_action.short_description = "Action"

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
        "product_info",
        "tag_badges",
        "price_display",
        "home_appearing_badge",
        "in_stock",
        "active",
        "edit_action",
    )
    list_display_links = ("primary_thumbnail", "product_info")
    list_filter = ("active", "in_stock", "tags", "date_updated")
    list_editable = ("in_stock", "active")
    search_fields = ("name", "description")
    ordering = ("name",)
    prepopulated_fields = {"slug": ("name",)}
    autocomplete_fields = ("tags",)
    inlines = (ProductImageInline,)

    def get_changelist(self, request, **kwargs):
        return ProductChangeList

    def row_number(self, obj):
        return format_html(
            '<span class="enstore-num">{}</span>',
            getattr(obj, "_row_no", "—"),
        )
    row_number.short_description = "No."

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related("productimage_set", "tags")

    def primary_thumbnail(self, obj):
        img = sorted(obj.productimage_set.all(), key=lambda i: i.id)[:1]
        if img:
            return _render_admin_thumb(img[0].thumbnail, img[0].image, size=44)
        return "—"
    primary_thumbnail.short_description = "Image"

    def product_info(self, obj):
        count = len(obj.productimage_set.all())
        return format_html(
            '<span class="enstore-prod-cell">'
            '<span class="enstore-prod-name">{}</span>'
            '<span class="enstore-prod-sub">{} {}</span>'
            "</span>",
            obj.name,
            count,
            "photo" if count == 1 else "photos",
        )
    product_info.short_description = "Product"
    product_info.admin_order_field = "name"

    def tag_badges(self, obj):
        tags = list(obj.tags.all())
        if not tags:
            return "—"
        return format_html_join(
            " ",
            '<span class="enstore-pill enstore-pill--neutral">{}</span>',
            ((t.name,) for t in tags[:3]),
        )
    tag_badges.short_description = "Category"

    def price_display(self, obj):
        return format_html('<span class="enstore-price">${}</span>', obj.price)
    price_display.short_description = "Price"
    price_display.admin_order_field = "price"

    def image_count(self, obj):
        count = obj.productimage_set.count()
        return format_html(
            '<span class="enstore-pill enstore-pill--neutral">{} {}</span>',
            count,
            "photo" if count == 1 else "photos",
        )
    image_count.short_description = "Photos"

    def home_appearing_badge(self, obj):
        in_gallery = getattr(obj, "_in_gallery", False)
        in_landing = getattr(obj, "_in_landing", False)
        if in_gallery or in_landing:
            where = (
                "Gallery & Landing Page"
                if (in_gallery and in_landing)
                else ("Gallery" if in_gallery else "Landing Page")
            )
            return format_html(
                '<span class="enstore-pill enstore-pill--success" title="{}">In Appearing</span>',
                where,
            )
        return format_html('<span class="enstore-num">—</span>')
    home_appearing_badge.short_description = "Home Page"

    def edit_action(self, obj):
        return _render_edit_btn("admin:main_product_change", obj.pk)
    edit_action.short_description = "Action"

admin.site.register(models.Product, ProductAdmin)

class ProductTagAdmin(admin.ModelAdmin):
    list_display = ("name", "slug", "product_count", "active", "edit_action")
    list_editable = ("active",)
    list_filter = ("active",)
    search_fields = ("name",)
    prepopulated_fields = {"slug": ("name",)}

    def get_queryset(self, request):
        return super().get_queryset(request).annotate(
            _product_count=Count("product", filter=Q(product__active=True), distinct=True)
        )

    def changelist_view(self, request, extra_context=None):
        extra_context = {
            **(extra_context or {}),
            "title": "Select product tag to change ( Categories )",
        }
        return super().changelist_view(request, extra_context=extra_context)

    def product_count(self, obj):
        c = getattr(obj, "_product_count", 0)
        return format_html(
            '<span class="enstore-pill enstore-pill--neutral">{} {}</span>',
            c,
            "product" if c == 1 else "products",
        )
    product_count.short_description = "Products"
    product_count.admin_order_field = "_product_count"

    def edit_action(self, obj):
        return _render_edit_btn("admin:main_producttag_change", obj.pk)
    edit_action.short_description = "Action"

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
        count = len(obj.product.productimage_set.all())
        product_url = reverse("admin:main_product_change", args=[obj.product_id])
        return format_html(
            '<div style="display:flex;flex-direction:column;gap:6px;">'
            '<a href="{}" style="font-size:13px;font-weight:700;text-decoration:none;">{}</a>'
            '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">'
            '<span style="display:inline-block;padding:2px 8px;border-radius:999px;'
            'background:rgba(148,163,184,0.16);font-size:11px;font-weight:600;">{} {}</span>'
            '<span style="font-size:11px;opacity:0.75;">${}</span>'
            '<a href="{}" class="enstore-btn-edit">Manage all →</a>'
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
            img_url = None
            if imgs:
                target = imgs[0].thumbnail or imgs[0].image
                if target:
                    try:
                        img_url = target.url
                    except ValueError:
                        img_url = None
            if img_url:
                return format_html(
                    '<div id="enstore-product-preview" class="enstore-live-preview">'
                    '<div class="enstore-live-preview-thumb">'
                    '<img src="{}" alt="{}" />'
                    "</div>"
                    '<div class="enstore-live-preview-meta">'
                    '<span class="enstore-live-preview-name">{}</span>'
                    '<span class="enstore-live-preview-price">${}</span>'
                    "</div>"
                    "</div>",
                    img_url,
                    obj.product.name,
                    obj.product.name,
                    f"{obj.product.price:.2f}",
                )
            return format_html(
                '<div id="enstore-product-preview" class="enstore-live-preview">'
                '<div class="enstore-live-preview-meta">'
                '<span class="enstore-live-preview-name">{}</span>'
                '<span class="enstore-live-preview-price">${}</span>'
                '<span class="enstore-live-preview-empty">No image uploaded yet</span>'
                "</div>"
                "</div>",
                obj.product.name,
                f"{obj.product.price:.2f}",
            )
        return format_html(
            '<div id="enstore-product-preview" class="enstore-live-preview">'
            '<span class="enstore-live-preview-empty">Select a product above to preview its thumbnail</span>'
            "</div>"
        )
    product_preview.short_description = "Product Preview"

    def edit_action(self, obj):
        return _render_edit_btn(self.edit_url_name, obj.pk)
    edit_action.short_description = "Action"


# ── Featured Gallery Admin (Max 10) ───────────────────────────

@admin.register(models.FeaturedGalleryProduct)
class FeaturedGalleryProductAdmin(BaseFeaturedProductAdmin):
    list_display = (
        "row_number",
        "order",
        "product_thumbnail",
        "product_name",
        "product_price",
        "appearing_status",
        "edit_action",
    )
    list_display_links = ("product_thumbnail", "product_name")
    list_editable = ("order",)
    fields = ("product", "product_preview", "order")
    edit_url_name = "admin:main_featuredgalleryproduct_change"

    def get_changelist(self, request, **kwargs):
        return GalleryFeaturedChangeList

    def appearing_status(self, obj):
        if getattr(obj, "_is_appearing", False):
            return format_html('<span class="enstore-pill enstore-pill--success">In Appearing</span>')
        return format_html('<span class="enstore-pill enstore-pill--danger">Hidden</span>')
    appearing_status.short_description = "Home Status"

    def row_number(self, obj):
        return format_html(
            '<span style="font-weight:700;color:var(--body-quiet-color,#64748b);'
            'font-variant-numeric:tabular-nums;">{}</span>',
            getattr(obj, "_row_no", "—"),
        )
    row_number.short_description = "No."

    def has_add_permission(self, request):
        if models.FeaturedGalleryProduct.objects.count() >= models.FeaturedGalleryProduct.MAX_ITEMS:
            return False
        return super().has_add_permission(request)

    def changelist_view(self, request, extra_context=None):
        extra_context = {
            **(extra_context or {}),
            "title": "Select Gallery Product to change ( Animation <-- )",
        }
        return super().changelist_view(request, extra_context=extra_context)


# ── Products in Landing Page Admin (Max 12) ───────────────────

@admin.register(models.LandingFeaturedProduct)
class LandingFeaturedProductAdmin(BaseFeaturedProductAdmin):
    list_display = ("row_number", "order", "product_thumbnail", "product_name", "product_price", "product_active", "edit_action")
    list_display_links = ("product_thumbnail", "product_name")
    list_editable = ("order",)
    fields = ("product", "product_preview", "order")
    edit_url_name = "admin:main_landingfeaturedproduct_change"

    def get_changelist(self, request, **kwargs):
        return LandingFeaturedChangeList

    def row_number(self, obj):
        return format_html(
            '<span style="font-weight:700;color:var(--body-quiet-color,#64748b);'
            'font-variant-numeric:tabular-nums;">{}</span>',
            getattr(obj, "_row_no", "—"),
        )
    row_number.short_description = "No."

    def product_active(self, obj):
        if getattr(obj, "_is_appearing", obj.product.active):
            return format_html('<span class="enstore-pill enstore-pill--success">In Appearing</span>')
        return format_html('<span class="enstore-pill enstore-pill--danger">Hidden</span>')
    product_active.short_description = "Home Status"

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
    list_display = ("basket_code", "user_display", "items_preview", "item_count_badge", "status", "edit_action")
    list_display_links = ("basket_code", "user_display")
    list_editable = ("status",)
    list_filter = ("status",)
    search_fields = ("user__email", "user__first_name", "user__last_name")
    inlines = (BasketLineInline,)

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("user")
            .prefetch_related("basketline_set__product")
        )

    def basket_code(self, obj):
        return format_html('<span class="enstore-num">#{}</span>', obj.id)
    basket_code.short_description = "ID"
    basket_code.admin_order_field = "id"

    def user_display(self, obj):
        return obj.user.email if obj.user else "Guest session"
    user_display.short_description = "Customer"
    user_display.admin_order_field = "user__email"

    def items_preview(self, obj):
        lines = list(obj.basketline_set.all())
        if not lines:
            return format_html('<span class="enstore-num">Empty cart</span>')
        names = [f"{line.product.name} ×{line.quantity}" for line in lines[:2]]
        extra = f" +{len(lines) - 2} more" if len(lines) > 2 else ""
        return ", ".join(names) + extra
    items_preview.short_description = "Items"

    def item_count_badge(self, obj):
        qty = obj.count()
        return format_html(
            '<span class="enstore-pill enstore-pill--accent">{} {}</span>',
            qty,
            "item" if qty == 1 else "items",
        )
    item_count_badge.short_description = "Qty"

    def edit_action(self, obj):
        return _render_edit_btn("admin:main_basket_change", obj.pk)
    edit_action.short_description = "Action"


# --- Pages 125 - 127: Order Admin with Inline Lines & Fieldsets ---
class OrderLineInline(admin.TabularInline):
    model = models.OrderLine
    raw_id_fields = ("product",)


@admin.register(models.Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "order_code",
        "user",
        "shipping_name",
        "items_summary",
        "order_total",
        "status",
        "created_date",
        "edit_action",
    )
    list_display_links = ("order_code", "user")
    list_editable = ("status",)
    list_filter = ("status", "shipping_country", "date_added")
    search_fields = ("id", "user__email", "shipping_name", "billing_name")
    inlines = (OrderLineInline,)

    def get_queryset(self, request):
        return (
            super()
            .get_queryset(request)
            .select_related("user")
            .prefetch_related("lines__product")
        )

    def order_code(self, obj):
        return format_html('<span class="enstore-num">#{}</span>', obj.id)
    order_code.short_description = "Order"
    order_code.admin_order_field = "id"

    def items_summary(self, obj):
        count = len(obj.lines.all())
        return format_html(
            '<span class="enstore-pill enstore-pill--neutral">{} {}</span>',
            count,
            "item" if count == 1 else "items",
        )
    items_summary.short_description = "Items"

    def order_total(self, obj):
        total = sum(
            (
                line.unit_price if line.unit_price is not None else line.product.price
                for line in obj.lines.all()
            ),
            0,
        )
        return format_html('<span class="enstore-price">${}</span>', f"{total:.2f}")
    order_total.short_description = "Total"

    def created_date(self, obj):
        return obj.date_added.strftime("%b %d, %Y") if obj.date_added else "—"
    created_date.short_description = "Date"
    created_date.admin_order_field = "date_added"

    def edit_action(self, obj):
        return _render_edit_btn("admin:main_order_change", obj.pk)
    edit_action.short_description = "Action"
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


@admin.register(models.ProductReview)
class ProductReviewAdmin(admin.ModelAdmin):
    list_display = (
        "product",
        "user",
        "rating",
        "title",
        "verified_purchase",
        "created_at",
    )
    list_filter = ("rating", "verified_purchase", "created_at")
    search_fields = ("product__name", "user__email", "title", "comment")
    autocomplete_fields = ("product", "user")
    readonly_fields = ("created_at", "updated_at")

    def get_queryset(self, request):
        return super().get_queryset(request).select_related("product", "user")


# --- Contact Inbox & KHQR Payment Audit ---

@admin.register(models.ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "email",
        "message_preview",
        "is_read",
        "created_at",
        "edit_action",
    )
    list_display_links = ("name", "email")
    list_editable = ("is_read",)
    list_filter = ("is_read", "created_at")
    search_fields = ("name", "email", "message")
    readonly_fields = ("created_at",)
    fields = ("name", "email", "message", "is_read", "created_at")
    ordering = ("-created_at",)
    actions = ("mark_as_read", "mark_as_unread")

    def message_preview(self, obj):
        text = " ".join(obj.message.split())
        return text if len(text) <= 80 else f"{text[:77]}…"
    message_preview.short_description = "Message"

    def edit_action(self, obj):
        return _render_edit_btn("admin:main_contactmessage_change", obj.pk)
    edit_action.short_description = "Action"

    @admin.action(description="Mark selected messages as read")
    def mark_as_read(self, request, queryset):
        queryset.update(is_read=True)

    @admin.action(description="Mark selected messages as unread")
    def mark_as_unread(self, request, queryset):
        queryset.update(is_read=False)


@admin.register(models.PaymentIntent)
class PaymentIntentAdmin(admin.ModelAdmin):
    list_display = (
        "reference",
        "user",
        "amount_display",
        "status",
        "order_link",
        "created_at",
        "expires_at",
        "paid_at",
    )
    list_filter = ("status", "currency", "created_at")
    search_fields = ("reference", "md5", "user__email", "order__id")
    ordering = ("-created_at",)
    list_select_related = ("user", "order")
    readonly_fields = (
        "reference",
        "user",
        "basket",
        "billing_address",
        "shipping_address",
        "order",
        "provider",
        "amount",
        "currency",
        "md5",
        "qr_payload",
        "status",
        "bakong_response",
        "created_at",
        "updated_at",
        "expires_at",
        "paid_at",
    )
    fields = readonly_fields

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False

    def amount_display(self, obj):
        return format_html('<span class="enstore-price">{} {}</span>', obj.amount, obj.currency)
    amount_display.short_description = "Amount"
    amount_display.admin_order_field = "amount"

    def order_link(self, obj):
        if not obj.order_id:
            return "—"
        return format_html(
            '<a href="{}" class="enstore-btn-edit">#{} →</a>',
            reverse("admin:main_order_change", args=[obj.order_id]),
            obj.order_id,
        )
    order_link.short_description = "Order"
    order_link.admin_order_field = "order_id"
