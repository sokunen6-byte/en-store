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
from django.http import JsonResponse
from main.search_tree import build_admin_search_tree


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


urlpatterns = [
    path("", api_root_status, name="api_status"),
    path("api/health/", api_root_status, name="api_health"),
    path("admin/search-tree/", admin_search_tree_view, name="admin_search_tree"),
    path("admin/", admin.site.urls),
    path("api/", include("main.api.urls")),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
