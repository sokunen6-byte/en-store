"""
EnStore Storefront REST API Views (/api/)

Handles all JSON requests from the React frontend:
- Auth: Register, JWT Login ("Remember Me"), Refresh, Current User (/api/auth/...)
- Catalog: Products, Categories/Tags, Reviews, Gallery (10), Landing (12)
- Cart & Checkout: BasketView, BasketItemDetailView, CheckoutView, Orders, Addresses
"""

from rest_framework import generics, viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.throttling import AnonRateThrottle, ScopedRateThrottle, UserRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView
from django.db import IntegrityError, transaction
from django.db.models import Avg, Count, F
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from django.utils import timezone
from main import exceptions, models
from main.search_tree import build_product_tree
from . import serializers

User = get_user_model()

MAX_BASKET_LINE_QUANTITY = 99


def _empty_basket_payload():
    return {
        "id": None,
        "status": models.Basket.OPEN,
        "total_items": 0,
        "total_price": "0.00",
        "lines": [],
    }


def _prefetch_basket(basket_id):
    return (
        models.Basket.objects.prefetch_related(
            "basketline_set__product__tags",
            "basketline_set__product__productimage_set",
        )
        .get(pk=basket_id)
    )


def _pending_khqr_payment_exists(user):
    return models.PaymentIntent.objects.filter(
        user=user,
        status=models.PaymentIntent.PENDING,
        expires_at__gt=timezone.now(),
    ).exists()


def _pending_khqr_payment_error():
    return Response(
        {
            "error": (
                "You have a pending KHQR payment. Complete or cancel it before "
                "changing your cart."
            )
        },
        status=status.HTTP_409_CONFLICT,
    )


# ── Auth Views ────────────────────────────────────────────────

class RememberMeTokenObtainPairView(TokenObtainPairView):
    """Issues standard JWTs or extends refresh lifetime to 30 days when remember_me is true."""
    serializer_class = serializers.RememberMeTokenObtainPairSerializer
    throttle_scope = "login"


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = serializers.UserRegistrationSerializer
    permission_classes = (permissions.AllowAny,)
    throttle_scope = "register"


class CurrentUserView(generics.RetrieveUpdateAPIView):
    serializer_class = serializers.UserSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self):
        return self.request.user


# ── Category / ProductTag Views ───────────────────────────────

class ProductTagViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.ProductTagSerializer

    def get_queryset(self):
        if self.request.user.is_staff and self.action not in ("list", "suggest"):
            return models.ProductTag.objects.all()
        return models.ProductTag.objects.filter(active=True)

    def get_permissions(self):
        if self.action in ["list", "retrieve", "suggest"]:
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    @action(detail=False, methods=["get"], url_path="suggest")
    def suggest(self, request):
        query = request.query_params.get("q", "")
        return Response(build_product_tree(query, request=request, limit=16))


# ── Product Views ─────────────────────────────────────────────

class ProductViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.ProductSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "suggest"]:
            return [permissions.AllowAny()]
        return [permissions.IsAdminUser()]

    @action(detail=False, methods=["get"], url_path="suggest")
    def suggest(self, request):
        query = request.query_params.get("q", "")
        return Response(build_product_tree(query, request=request, limit=16))

    def get_queryset(self):
        if self.request.user.is_staff and self.action not in ("list", "suggest"):
            qs = models.Product.objects.all()
        else:
            qs = models.Product.objects.active()
        qs = qs.prefetch_related("tags", "productimage_set").annotate(
            _average_rating=Avg("reviews__rating"),
            _review_count=Count("reviews", distinct=True),
        )
        tag_slug = self.request.query_params.get("tag")
        if tag_slug and tag_slug != "all":
            qs = qs.filter(tags__slug=tag_slug).distinct()

        search = self.request.query_params.get("search")
        if search:
            qs = qs.filter(name__icontains=search)

        sort = self.request.query_params.get("sort")
        if sort == "price_asc":
            qs = qs.order_by("price")
        elif sort == "price_desc":
            qs = qs.order_by("-price")
        else:
            qs = qs.order_by("name")

        return qs


class ProductImageUploadView(APIView):
    permission_classes = [permissions.IsAdminUser]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, product_id):
        product = get_object_or_404(models.Product, pk=product_id)
        upload_serializer = serializers.ProductImageUploadSerializer(data=request.data)
        upload_serializer.is_valid(raise_exception=True)
        image_file = upload_serializer.validated_data["image"]
        img = models.ProductImage.objects.create(product=product, image=image_file)
        return Response(
            serializers.ProductImageSerializer(img, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


# ── Product Review Views ──────────────────────────────────────

class ProductReviewListCreateView(APIView):
    throttle_scope = "review"

    def get_permissions(self):
        if self.request.method == "GET":
            return [permissions.AllowAny()]
        return [permissions.IsAuthenticated()]

    def get_throttles(self):
        if self.request.method == "POST":
            return [ScopedRateThrottle()]
        return [AnonRateThrottle(), UserRateThrottle()]

    def get(self, request, product_id):
        product_qs = (
            models.Product.objects.all()
            if request.user.is_staff
            else models.Product.objects.active()
        )
        product = get_object_or_404(product_qs, pk=product_id)

        reviews = list(
            models.ProductReview.objects.filter(product=product)
            .select_related("user")
            .order_by("-created_at")
        )
        review_count = len(reviews)
        average_rating = (
            round(sum(r.rating for r in reviews) / review_count, 1)
            if review_count
            else 0.0
        )
        rating_breakdown = {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0}
        for r in reviews:
            key = str(r.rating)
            if key in rating_breakdown:
                rating_breakdown[key] += 1

        results = serializers.ProductReviewSerializer(
            reviews, many=True, context={"request": request}
        ).data
        user_review = None
        if request.user.is_authenticated:
            for item in results:
                if item["is_owner"]:
                    user_review = item
                    break

        return Response(
            {
                "average_rating": average_rating,
                "review_count": review_count,
                "rating_breakdown": rating_breakdown,
                "user_review": user_review,
                "results": results,
            }
        )

    def post(self, request, product_id):
        product = models.Product.objects.filter(pk=product_id, active=True).first()
        if not product:
            return Response(
                {"error": "Product not found or inactive."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = serializers.ProductReviewSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)

        if models.ProductReview.objects.filter(
            product=product, user=request.user
        ).exists():
            return Response(
                {"error": "You have already reviewed this product."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        verified_purchase = models.OrderLine.objects.filter(
            order__user=request.user, product=product
        ).exists()

        try:
            review = serializer.save(
                product=product,
                user=request.user,
                verified_purchase=verified_purchase,
            )
        except IntegrityError:
            return Response(
                {"error": "You have already reviewed this product."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            serializers.ProductReviewSerializer(
                review, context={"request": request}
            ).data,
            status=status.HTTP_201_CREATED,
        )


class ProductReviewDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, product_id, review_id):
        review = get_object_or_404(
            models.ProductReview.objects.select_related("user"),
            pk=review_id,
            product_id=product_id,
        )
        if review.user_id != request.user.id:
            return Response(
                {"error": "You can only edit your own review."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = serializers.ProductReviewSerializer(
            review, data=request.data, partial=True, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, product_id, review_id):
        review = get_object_or_404(
            models.ProductReview,
            pk=review_id,
            product_id=product_id,
        )
        if review.user_id != request.user.id and not request.user.is_staff:
            return Response(
                {"error": "You do not have permission to delete this review."},
                status=status.HTTP_403_FORBIDDEN,
            )
        review.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class GalleryView(generics.ListAPIView):
    """Returns up to 10 products pinned to the homepage gallery, ordered by FeaturedGalleryProduct.order.
    Falls back to active products with images when no items are pinned."""
    permission_classes = [permissions.AllowAny]
    serializer_class = serializers.ProductSerializer

    def get_queryset(self):
        pinned = list(
            models.FeaturedGalleryProduct.objects.select_related("product")
            .prefetch_related("product__tags", "product__productimage_set")
            .order_by("order", "id")
        )

        if pinned:
            # Return products in pinned order, keeping only active ones with images (max 10)
            return [
                entry.product
                for entry in pinned
                if entry.product.active and bool(entry.product.productimage_set.all())
            ][: models.FeaturedGalleryProduct.MAX_ITEMS]
        # Fallback: active products with at least one image (max 10)
        return list(
            models.Product.objects.active().prefetch_related(
                "tags", "productimage_set"
            ).filter(productimage__isnull=False).distinct().order_by("name")[
                : models.FeaturedGalleryProduct.MAX_ITEMS
            ]
        )

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={"request": request})
        return Response(serializer.data)


class LandingFeaturedView(generics.ListAPIView):
    """Returns up to 12 curated products for the homepage landing grid.
    Falls back to the first 12 active products when none are pinned."""
    permission_classes = [permissions.AllowAny]
    serializer_class = serializers.ProductSerializer

    def get_queryset(self):
        pinned = models.LandingFeaturedProduct.objects.select_related(
            "product"
        ).prefetch_related(
            "product__tags", "product__productimage_set"
        ).order_by("order", "id")

        if pinned.exists():
            return [
                entry.product
                for entry in pinned
                if entry.product.active
            ][: models.LandingFeaturedProduct.MAX_ITEMS]

        return list(
            models.Product.objects.active().prefetch_related(
                "tags", "productimage_set"
            ).order_by("name")[: models.LandingFeaturedProduct.MAX_ITEMS]
        )

    def list(self, request, *args, **kwargs):
        queryset = self.get_queryset()
        serializer = self.get_serializer(queryset, many=True, context={"request": request})
        return Response(serializer.data)


# ── Basket (Cart) Views ───────────────────────────────────────

class BasketView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        if not request.user.is_authenticated:
            return Response(_empty_basket_payload())

        basket = (
            models.Basket.objects.filter(
                user=request.user, status=models.Basket.OPEN
            )
            .prefetch_related(
                "basketline_set__product__tags",
                "basketline_set__product__productimage_set",
            )
            .first()
        )
        if not basket:
            return Response(_empty_basket_payload())

        serializer = serializers.BasketSerializer(basket, context={"request": request})
        return Response(serializer.data)

    def post(self, request):
        """Add item to basket or increment quantity"""
        if not request.user.is_authenticated:
            return Response(
                {"error": "Authentication required. Please log in or register to add items and place an order."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if _pending_khqr_payment_exists(request.user):
            return _pending_khqr_payment_error()

        input_serializer = serializers.BasketAddItemSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)
        product_id = input_serializer.validated_data["product_id"]
        quantity = input_serializer.validated_data["quantity"]

        product = get_object_or_404(models.Product, pk=product_id)
        if not product.active or not product.in_stock:
            return Response(
                {"error": "This product is currently unavailable or out of stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            basket = (
                models.Basket.objects.select_for_update()
                .filter(user=request.user, status=models.Basket.OPEN)
                .first()
            )
            if not basket:
                basket = models.Basket.objects.create(
                    user=request.user, status=models.Basket.OPEN
                )

            basket_line, created = models.BasketLine.objects.select_for_update().get_or_create(
                basket=basket,
                product=product,
                defaults={"quantity": quantity},
            )
            if not created:
                if basket_line.quantity + quantity > MAX_BASKET_LINE_QUANTITY:
                    return Response(
                        {"error": f"Maximum quantity per item is {MAX_BASKET_LINE_QUANTITY}."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                models.BasketLine.objects.filter(pk=basket_line.pk).update(
                    quantity=F("quantity") + quantity
                )

        basket = _prefetch_basket(basket.pk)
        serializer = serializers.BasketSerializer(basket, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class BasketItemDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, line_id):
        if _pending_khqr_payment_exists(request.user):
            return _pending_khqr_payment_error()
        input_serializer = serializers.BasketItemUpdateSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)
        q = input_serializer.validated_data["quantity"]

        line = get_object_or_404(
            models.BasketLine,
            pk=line_id,
            basket__user=request.user,
            basket__status=models.Basket.OPEN,
        )
        basket_id = line.basket_id
        if q <= 0:
            line.delete()
        else:
            line.quantity = q
            line.save(update_fields=["quantity"])

        basket = _prefetch_basket(basket_id)
        serializer = serializers.BasketSerializer(basket, context={"request": request})
        return Response(serializer.data)

    def delete(self, request, line_id):
        if _pending_khqr_payment_exists(request.user):
            return _pending_khqr_payment_error()
        line = get_object_or_404(
            models.BasketLine,
            pk=line_id,
            basket__user=request.user,
            basket__status=models.Basket.OPEN,
        )
        basket_id = line.basket_id
        line.delete()
        basket = _prefetch_basket(basket_id)
        serializer = serializers.BasketSerializer(basket, context={"request": request})
        return Response(serializer.data)


# ── Address Views ─────────────────────────────────────────────

class AddressViewSet(viewsets.ModelViewSet):
    serializer_class = serializers.AddressSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return models.Address.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# ── Order Views ───────────────────────────────────────────────

class OrderViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = serializers.OrderSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        qs = models.Order.objects.prefetch_related(
            "lines__product__tags",
            "lines__product__productimage_set",
        ).order_by("-date_added")
        if self.request.user.is_staff:
            return qs
        return qs.filter(user=self.request.user)


class CheckoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    throttle_scope = "checkout"

    def post(self, request):
        if _pending_khqr_payment_exists(request.user):
            return _pending_khqr_payment_error()
        input_serializer = serializers.CheckoutSerializer(data=request.data)
        input_serializer.is_valid(raise_exception=True)
        billing_address_id = input_serializer.validated_data["billing_address_id"]
        shipping_address_id = input_serializer.validated_data["shipping_address_id"]

        billing_address = get_object_or_404(
            models.Address, pk=billing_address_id, user=request.user
        )
        shipping_address = get_object_or_404(
            models.Address, pk=shipping_address_id, user=request.user
        )

        with transaction.atomic():
            basket = (
                models.Basket.objects.select_for_update()
                .filter(user=request.user, status=models.Basket.OPEN)
                .first()
            )
            if not basket:
                return Response(
                    {"error": "No open cart found"}, status=status.HTTP_400_BAD_REQUEST
                )

            if basket.is_empty():
                return Response(
                    {"error": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST
                )

            try:
                order = basket.create_order(
                    billing_address=billing_address, shipping_address=shipping_address
                )
            except exceptions.BasketException as exc:
                return Response(
                    {"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST
                )

        order = (
            models.Order.objects.prefetch_related(
                "lines__product__tags",
                "lines__product__productimage_set",
            )
            .get(pk=order.pk)
        )
        serializer = serializers.OrderSerializer(order, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)
