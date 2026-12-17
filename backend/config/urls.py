"""
URL configuration for EnStore project.

In this clean REST API architecture:
- /       -> API health and overview status (JSON)
- /api/   -> REST API endpoints for React frontend
- /admin/ -> Django Administration dashboard
"""

from django.contrib import admin
from django.contrib.admin.views.decorators import staff_member_required
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from django.http import FileResponse, Http404, JsonResponse
from django.shortcuts import get_object_or_404
from main import models as main_models
from main.admin import ProductAutocompleteJsonView
from main.dashboard_metrics import build_dashboard_metrics
from main.search_tree import build_admin_search_tree


def favicon_view(request):
    icon_path = settings.BASE_DIR / "main" / "static" / "logo" / "favicon.ico"
    if not icon_path.is_file():
        raise Http404("Favicon not found")
    return FileResponse(icon_path.open("rb"), content_type="image/x-icon")


def api_root_status(request):
    return JsonResponse(
        {
            "service": "EnStore Backend API",
            "status": "running",
            "version": "1.0.0",
            "documentation": "Connect via React frontend at http://localhost:5173",
            "api_routes": {
                "products": "/api/products/",
                "categories": "/api/tags/",
                "basket": "/api/basket/",
                "auth_login": "/api/auth/login/",
                "auth_register": "/api/auth/register/",
                "auth_profile": "/api/auth/me/",
                "orders": "/api/orders/",
                "admin_panel": "/admin/",
            },
        }
    )


@staff_member_required
def admin_search_tree_view(request):
    q = request.GET.get("q", "")
    model_name = request.GET.get("model", "")
    return JsonResponse(build_admin_search_tree(q, model_name=model_name, request=request))


@staff_member_required
def admin_dashboard_metrics_view(request):
    range_key = request.GET.get("range", "monthly").strip().lower()
    return JsonResponse(build_dashboard_metrics(range_key))


@staff_member_required
def admin_product_preview_view(request, product_id):
    product = get_object_or_404(
        main_models.Product.objects.prefetch_related("productimage_set"),
        pk=product_id,
    )
    imgs = sorted(product.productimage_set.all(), key=lambda i: i.id)
    thumb_url = None
    image_url = None
    if imgs:
        if imgs[0].thumbnail:
            try:
                thumb_url = imgs[0].thumbnail.url
            except ValueError:
                thumb_url = None
        if imgs[0].image:
            try:
                image_url = imgs[0].image.url
            except ValueError:
                image_url = None
    return JsonResponse(
        {
            "id": product.id,
            "name": product.name,
            "price": f"{product.price:.2f}",
            "thumbnail_url": thumb_url or image_url,
            "image_url": image_url or thumb_url,
        }
    )


urlpatterns = [
    path("", api_root_status, name="api_status"),
    path("favicon.ico", favicon_view, name="favicon"),
    path("api/health/", api_root_status, name="api_health"),
    path("admin/search-tree/", admin_search_tree_view, name="admin_search_tree"),
    path("admin/dashboard-metrics/", admin_dashboard_metrics_view, name="admin_dashboard_metrics"),
    path(
        "admin/product-preview/<int:product_id>/",
        admin_product_preview_view,
        name="admin_product_preview",
    ),
    path(
        "admin/autocomplete/",
        admin.site.admin_view(ProductAutocompleteJsonView.as_view(admin_site=admin.site)),
        name="enstore_admin_autocomplete",
    ),
    path("admin/", admin.site.urls),
    path("api/", include("main.api.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
