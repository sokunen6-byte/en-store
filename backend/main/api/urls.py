"""
EnStore Storefront API URLs (mounted at /api/ in config/urls.py)

Maps React frontend endpoints to views in main/api/views.py.
"""

from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView
from . import views, contact_views, payment_views

router = DefaultRouter()
router.register(r"products", views.ProductViewSet, basename="product")
router.register(r"tags", views.ProductTagViewSet, basename="tag")
router.register(r"addresses", views.AddressViewSet, basename="address")
router.register(r"orders", views.OrderViewSet, basename="order")

urlpatterns = [
    # Auth endpoints
    path("auth/register/", views.RegisterView.as_view(), name="api_register"),
    path("auth/login/", views.RememberMeTokenObtainPairView.as_view(), name="token_obtain_pair"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("auth/me/", views.CurrentUserView.as_view(), name="api_current_user"),

    # Basket (Cart)
    path("basket/", views.BasketView.as_view(), name="api_basket"),
    path("basket/items/<int:line_id>/", views.BasketItemDetailView.as_view(), name="api_basket_item"),

    # Checkout
    path("orders/checkout/", views.CheckoutView.as_view(), name="api_checkout"),

    # Bakong KHQR payments
    path("payments/khqr/", payment_views.KhqrPaymentCreateView.as_view(), name="api_khqr_create"),
    path("payments/khqr/<str:reference>/", payment_views.KhqrPaymentStatusView.as_view(), name="api_khqr_status"),
    path("payments/khqr/<str:reference>/verify/", payment_views.KhqrPaymentVerifyView.as_view(), name="api_khqr_verify"),
    path("payments/khqr/<str:reference>/cancel/", payment_views.KhqrPaymentCancelView.as_view(), name="api_khqr_cancel"),

    # Contact form
    path("contact/", contact_views.ContactMessageCreateView.as_view(), name="api_contact"),

    # Product image upload (Admin)
    path("products/<int:product_id>/images/", views.ProductImageUploadView.as_view(), name="api_product_image_upload"),

    # Product reviews
    path("products/<int:product_id>/reviews/", views.ProductReviewListCreateView.as_view(), name="api_product_reviews"),
    path("products/<int:product_id>/reviews/<int:review_id>/", views.ProductReviewDetailView.as_view(), name="api_product_review_detail"),

    # Homepage Gallery (pinned products)
    path("gallery/", views.GalleryView.as_view(), name="api_gallery"),

    # Homepage Landing Products (max 12 curated products)
    path("landing-products/", views.LandingFeaturedView.as_view(), name="api_landing_products"),

    # ViewSets
    path("", include(router.urls)),
]
