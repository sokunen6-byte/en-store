from decimal import Decimal
from django import template
from django.contrib.admin.views.main import PAGE_VAR
from django.urls import reverse
from django.utils import timezone
from main import models
from main.dashboard_metrics import build_dashboard_metrics

register = template.Library()


@register.simple_tag
def enstore_page_url(cl, page_num):
    """Build a changelist URL for a target 1-based page number preserving active filters/search."""
    return cl.get_query_string({PAGE_VAR: page_num})


@register.simple_tag
def get_enstore_dashboard_stats():
    return build_dashboard_metrics("monthly")


@register.simple_tag
def get_protected_product_orders(obj):
    """Return customer order details for OrderLines protecting a Product from deletion."""
    if not isinstance(obj, models.Product):
        return {"orders_count": 0, "lines_count": 0, "lines": []}

    status_meta = {
        models.Order.NEW: ("New", "amber"),
        models.Order.PAID: ("Paid", "info"),
        models.Order.DONE: ("Done", "success"),
    }

    lines_qs = (
        models.OrderLine.objects.filter(product=obj)
        .select_related("order", "order__user")
        .order_by("-order__date_added", "-id")
    )

    rows = []
    seen_orders = set()
    for line in lines_qs:
        order = line.order
        seen_orders.add(order.id)
        s_label, s_tone = status_meta.get(order.status, ("Unknown", "neutral"))
        price = Decimal(line.unit_price if line.unit_price is not None else obj.price)
        rows.append(
            {
                "line_id": line.id,
                "order_id": order.id,
                "order_code": f"#ORD-{order.id:04d}",
                "order_url": reverse("admin:main_order_change", args=[order.id]),
                "customer_name": order.shipping_name or order.user.email,
                "customer_email": order.user.email,
                "user_url": reverse("admin:main_user_change", args=[order.user_id]),
                "order_status_label": s_label,
                "order_status_tone": s_tone,
                "line_status_label": line.get_status_display(),
                "price_fmt": f"${price:,.2f}",
                "date_fmt": timezone.localtime(order.date_added).strftime("%b %d, %Y · %I:%M %p"),
            }
        )

    return {
        "orders_count": len(seen_orders),
        "lines_count": len(rows),
        "lines": rows,
    }
