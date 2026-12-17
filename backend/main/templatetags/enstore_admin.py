from django import template
from django.contrib.admin.views.main import PAGE_VAR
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
