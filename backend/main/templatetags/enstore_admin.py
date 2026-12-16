from django import template
from django.contrib.admin.views.main import PAGE_VAR
from main import models

register = template.Library()


@register.simple_tag
def enstore_page_url(cl, page_num):
    """Build a changelist URL for a target 1-based page number preserving active filters/search."""
    return cl.get_query_string({PAGE_VAR: page_num})


@register.simple_tag
def get_enstore_dashboard_stats():
    active_products = models.Product.objects.filter(active=True).count()
    total_products = models.Product.objects.count()
    out_of_stock = models.Product.objects.filter(active=True, in_stock=False).count()
    total_orders = models.Order.objects.count()
    new_orders = models.Order.objects.filter(status=models.Order.NEW).count()
    open_baskets = models.Basket.objects.filter(status=models.Basket.OPEN).count()
    gallery_count = models.FeaturedGalleryProduct.objects.count()
    landing_count = models.LandingFeaturedProduct.objects.count()
    total_users = models.User.objects.count()
    total_tags = models.ProductTag.objects.filter(active=True).count()

    return {
        "active_products": active_products,
        "total_products": total_products,
        "out_of_stock": out_of_stock,
        "total_orders": total_orders,
        "new_orders": new_orders,
        "open_baskets": open_baskets,
        "gallery_count": gallery_count,
        "gallery_max": models.FeaturedGalleryProduct.MAX_ITEMS,
        "landing_count": landing_count,
        "landing_max": models.LandingFeaturedProduct.MAX_ITEMS,
        "total_users": total_users,
        "total_tags": total_tags,
    }
