from collections import OrderedDict
from urllib.parse import urlencode
from django.db.models import Count, Q
from django.urls import reverse
from . import models


def _absolute_url(request, file_field):
    if not file_field:
        return None
    try:
        url = file_field.url
    except ValueError:
        return None
    return request.build_absolute_uri(url) if request else url


def _serialize_product_node(
    product,
    request=None,
    include_admin_urls=False,
    appearing_ids=None,
    section_edit_urls=None,
):
    images = sorted(product.productimage_set.all(), key=lambda img: img.id)
    first_img = images[0] if images else None
    thumb_url = None
    if first_img:
        thumb_url = _absolute_url(request, first_img.thumbnail or first_img.image)

    node = {
        "id": product.id,
        "name": product.name,
        "slug": product.slug,
        "price": str(product.price),
        "in_stock": product.in_stock,
        "thumbnail_url": thumb_url,
        "image_count": len(images),
    }
    if include_admin_urls:
        node["is_appearing"] = bool(appearing_ids and product.id in appearing_ids)
        if section_edit_urls and product.id in section_edit_urls:
            node["admin_url"] = section_edit_urls[product.id]
        else:
            node["admin_url"] = reverse("admin:main_product_change", args=[product.id])
        node["images_url"] = f"{reverse('admin:main_productimage_changelist')}?{urlencode({'q': product.name})}"
    return node


def build_product_trie(
    query,
    request=None,
    limit=16,
    include_admin_urls=False,
    appearing_ids=None,
    section_edit_urls=None,
):
    """Return categories and products grouped into a Category -> Products trie."""
    q = (query or "").strip()

    products_qs = (
        models.Product.objects.active()
        .prefetch_related("tags", "productimage_set")
        .order_by("name")
    )
    if q:
        products_qs = products_qs.filter(
            Q(name__icontains=q)
            | Q(description__icontains=q)
            | Q(tags__name__icontains=q)
        ).distinct()

    products = list(products_qs)
    if q:
        q_low = q.lower()
        products.sort(
            key=lambda p: (
                0 if p.name.lower().startswith(q_low) else 1 if q_low in p.name.lower() else 2,
                p.name.lower(),
            )
        )
    products = products[:limit]

    grouped = OrderedDict()
    for product in products:
        tags = sorted(
            (t for t in product.tags.all() if t.active),
            key=lambda t: t.name,
        )
        # If query matches specific tag(s), prefer placing under that tag branch
        matched_tags = [t for t in tags if q and q.lower() in t.name.lower()] if q else []
        primary = matched_tags[0] if matched_tags else (tags[0] if tags else None)
        cat_key = primary.slug if primary else "__other__"
        if cat_key not in grouped:
            grouped[cat_key] = {
                "category": {
                    "id": primary.id if primary else None,
                    "name": primary.name if primary else "Other",
                    "slug": primary.slug if primary else "all",
                },
                "products": [],
            }
        grouped[cat_key]["products"].append(
            _serialize_product_node(
                product,
                request=request,
                include_admin_urls=include_admin_urls,
                appearing_ids=appearing_ids,
                section_edit_urls=section_edit_urls,
            )
        )

    tags_qs = models.ProductTag.objects.filter(active=True).annotate(
        product_count=Count("product", filter=Q(product__active=True), distinct=True)
    )
    if q:
        tags_qs = tags_qs.filter(name__icontains=q)
    categories = [
        {
            "id": t.id,
            "name": t.name,
            "slug": t.slug,
            "product_count": t.product_count,
        }
        for t in tags_qs.order_by("name")[:8]
    ]

    return {
        "query": q,
        "tree": list(grouped.values()),
        "categories": categories,
    }


def build_admin_search_trie(query, model_name="", request=None):
    """Build live admin suggestion trie combining page-specific matches + product trie."""
    q = (query or "").strip()
    model_key = (model_name or "").strip().lower()

    gallery_ids, landing_ids = models.get_homepage_appearing_product_ids()
    if model_key == "featuredgalleryproduct":
        target_appearing_ids = gallery_ids
    elif model_key == "landingfeaturedproduct":
        target_appearing_ids = landing_ids
    else:
        target_appearing_ids = gallery_ids | landing_ids

    section_edit_urls = {}
    page_matches = []
    page_label = ""

    if model_key in ("featuredgalleryproduct", "landingfeaturedproduct"):
        model_map = {
            "featuredgalleryproduct": (
                "Gallery Products",
                models.FeaturedGalleryProduct,
                "admin:main_featuredgalleryproduct_change",
            ),
            "landingfeaturedproduct": (
                "Products in Landing page",
                models.LandingFeaturedProduct,
                "admin:main_landingfeaturedproduct_change",
            ),
        }
        page_label, model_cls, url_name = model_map[model_key]
        all_entries = list(
            model_cls.objects.select_related("product")
            .prefetch_related("product__productimage_set")
            .order_by("order", "id")
        )
        for entry in all_entries:
            section_edit_urls.setdefault(entry.product_id, reverse(url_name, args=[entry.id]))

        filtered_entries = (
            [e for e in all_entries if q.lower() in e.product.name.lower()]
            if q
            else all_entries
        )
        for entry in filtered_entries[: model_cls.MAX_ITEMS]:
            p = entry.product
            imgs = sorted(p.productimage_set.all(), key=lambda i: i.id)
            thumb = _absolute_url(request, imgs[0].thumbnail or imgs[0].image) if imgs else None
            page_matches.append({
                "id": entry.id,
                "product_id": p.id,
                "label": p.name,
                "meta": f"Order #{entry.order} · ${p.price}",
                "thumbnail_url": thumb,
                "url": reverse(url_name, args=[entry.id]),
                "is_appearing": p.id in target_appearing_ids,
            })
    elif model_key == "producttag":
        page_label = "Product tags"
        qs = models.ProductTag.objects.all()
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(slug__icontains=q))
        for tag in qs.order_by("name")[:8]:
            page_matches.append({
                "id": tag.id,
                "label": tag.name,
                "meta": tag.slug,
                "thumbnail_url": None,
                "url": reverse("admin:main_producttag_change", args=[tag.id]),
            })
    elif model_key == "order":
        page_label = "Orders"
        qs = models.Order.objects.select_related("user")
        if q:
            order_filter = Q(user__email__icontains=q) | Q(billing_name__icontains=q)
            if q.isdigit():
                order_filter |= Q(id=int(q))
            qs = qs.filter(order_filter)
        for order in qs.order_by("-id")[:8]:
            page_matches.append({
                "id": order.id,
                "label": f"Order #{order.id} — {order.user.email}",
                "meta": order.get_status_display(),
                "thumbnail_url": None,
                "url": reverse("admin:main_order_change", args=[order.id]),
            })
    elif model_key == "user":
        page_label = "Users"
        qs = models.User.objects.all()
        if q:
            qs = qs.filter(Q(email__icontains=q) | Q(first_name__icontains=q) | Q(last_name__icontains=q))
        for user in qs.order_by("email")[:8]:
            full = f"{user.first_name} {user.last_name}".strip()
            page_matches.append({
                "id": user.id,
                "label": user.email,
                "meta": full or ("Staff" if user.is_staff else "Customer"),
                "thumbnail_url": None,
                "url": reverse("admin:main_user_change", args=[user.id]),
            })

    product_data = build_product_trie(
        q,
        request=request,
        limit=20,
        include_admin_urls=True,
        appearing_ids=target_appearing_ids,
        section_edit_urls=section_edit_urls or None,
    )
    return {
        "query": q,
        "page_label": page_label,
        "page_matches": page_matches,
        "tree": product_data["tree"],
        "categories": product_data["categories"],
    }
