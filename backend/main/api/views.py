from datetime import timedelta
from rest_framework import generics, viewsets, status, permissions
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework_simplejwt.tokens import RefreshToken
from rest_framework_simplejwt.views import TokenObtainPairView
from django.shortcuts import get_object_or_404
from django.contrib.auth import get_user_model
from main import models
from main.search_tree import build_product_tree
from . import serializers

User = get_user_model()


# ── Auth Views ────────────────────────────────────────────────

class RememberMeTokenObtainPairView(TokenObtainPairView):
    """Issues standard JWTs or extends refresh lifetime to 30 days when remember_me is set."""

    def post(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = dict(serializer.validated_data)

        if request.data.get("remember_me"):
            refresh = RefreshToken.for_user(serializer.user)
            refresh.set_exp(lifetime=timedelta(days=30))
            data["refresh"] = str(refresh)
            data["access"] = str(refresh.access_token)

        return Response(data, status=status.HTTP_200_OK)


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = serializers.UserRegistrationSerializer
    permission_classes = (permissions.AllowAny,)


class CurrentUserView(generics.RetrieveUpdateAPIView):
    serializer_class = serializers.UserSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_object(self):
        return self.request.user


# ── Category / ProductTag Views ───────────────────────────────

class ProductTagViewSet(viewsets.ModelViewSet):
    queryset = models.ProductTag.objects.filter(active=True)
    serializer_class = serializers.ProductTagSerializer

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
        qs = models.Product.objects.active().prefetch_related(
            "tags", "productimage_set"
        )
        tag_slug = self.request.query_params.get("tag")
        if tag_slug and tag_slug != "all":
            qs = qs.filter(tags__slug=tag_slug)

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
        image_file = request.FILES.get("image")
        if not image_file:
            return Response(
                {"error": "No image file provided"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        img = models.ProductImage.objects.create(product=product, image=image_file)
        return Response(
            serializers.ProductImageSerializer(img, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class GalleryView(generics.ListAPIView):
    """Returns products pinned to the homepage gallery, ordered by FeaturedGalleryProduct.order.
    Falls back to all active products with images when no items are pinned."""
    permission_classes = [permissions.AllowAny]
    serializer_class = serializers.ProductSerializer

    def get_queryset(self):
        pinned = models.FeaturedGalleryProduct.objects.select_related(
            "product"
        ).prefetch_related(
            "product__tags", "product__productimage_set"
        ).order_by("order", "id")

        if pinned.exists():
            # Return products in pinned order, keeping only active ones with images
            return [
                entry.product
                for entry in pinned
                if entry.product.active and entry.product.productimage_set.exists()
            ]
        # Fallback: all active products with at least one image
        return list(
            models.Product.objects.active().prefetch_related(
                "tags", "productimage_set"
            ).filter(productimage__isnull=False).distinct().order_by("name")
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


class HeroFeaturedView(generics.ListAPIView):
    """Returns the featured products pinned for the homepage hero card deck composition (up to 4 cards).
    Falls back to active products with images if fewer than 4 are pinned."""
    permission_classes = [permissions.AllowAny]
    serializer_class = serializers.HeroFeaturedSerializer

    def get_queryset(self):
        pinned = list(
            models.HeroFeaturedProduct.objects.select_related(
                "product"
            ).prefetch_related(
                "product__tags", "product__productimage_set"
            ).filter(product__active=True).order_by("order", "id")[:4]
        )

        if len(pinned) >= 4:
            return pinned

        # If fewer than 4 are pinned, fill remaining slots from active products with images
        existing_ids = {entry.product_id for entry in pinned}
        needed = 4 - len(pinned)
        fallback_prods = models.Product.objects.active().prefetch_related(
            "tags", "productimage_set"
        ).filter(productimage__isnull=False).exclude(id__in=existing_ids).distinct().order_by("name")[:needed]

        default_badges = ["Editor's pick", "Trending now", "Staff favourite", "New arrival"]
        for idx, prod in enumerate(fallback_prods):
            order_num = len(pinned) + idx + 1
            badge_text = default_badges[(order_num - 1) % len(default_badges)]
            pinned.append(
                models.HeroFeaturedProduct(
                    id=-order_num,
                    product=prod,
                    order=order_num,
                    badge=badge_text,
                )
            )
        return pinned


# ── Basket (Cart) Views ───────────────────────────────────────

class BasketView(APIView):
    permission_classes = [permissions.AllowAny]

    def _get_basket(self, request):
        if request.user.is_authenticated:
            basket = models.Basket.objects.filter(
                user=request.user, status=models.Basket.OPEN
            ).first()
            if not basket:
                basket = models.Basket.objects.create(
                    user=request.user, status=models.Basket.OPEN
                )
            return basket
        # Fallback to session for guest users
        basket_id = request.session.get("basket_id")
        if basket_id:
            basket = models.Basket.objects.filter(
                id=basket_id, status=models.Basket.OPEN
            ).first()
            if basket:
                return basket
        basket = models.Basket.objects.create(status=models.Basket.OPEN)
        request.session["basket_id"] = basket.id
        return basket

    def get(self, request):
        basket = self._get_basket(request)
        serializer = serializers.BasketSerializer(basket, context={"request": request})
        return Response(serializer.data)

    def post(self, request):
        """Add item to basket or increment quantity"""
        if not request.user.is_authenticated:
            return Response(
                {"error": "Authentication required. Please log in or register to add items and place an order."},
                status=status.HTTP_401_UNAUTHORIZED,
            )
        basket = self._get_basket(request)
        product_id = request.data.get("product_id")
        quantity = int(request.data.get("quantity", 1))

        product = get_object_or_404(models.Product, pk=product_id)
        basket_line, created = models.BasketLine.objects.get_or_create(
            basket=basket, product=product
        )
        if not created:
            basket_line.quantity += quantity
        else:
            basket_line.quantity = quantity
        basket_line.save()

        serializer = serializers.BasketSerializer(basket, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class BasketItemDetailView(APIView):
    permission_classes = [permissions.AllowAny]

    def patch(self, request, line_id):
        line = get_object_or_404(models.BasketLine, pk=line_id)
        quantity = request.data.get("quantity")
        if quantity is not None:
            q = int(quantity)
            if q <= 0:
                line.delete()
            else:
                line.quantity = q
                line.save()
        serializer = serializers.BasketSerializer(line.basket, context={"request": request})
        return Response(serializer.data)

    def delete(self, request, line_id):
        line = get_object_or_404(models.BasketLine, pk=line_id)
        basket = line.basket
        line.delete()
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
        if self.request.user.is_staff:
            return models.Order.objects.all().order_by("-date_added")
        return models.Order.objects.filter(user=self.request.user).order_by("-date_added")


class CheckoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        basket = models.Basket.objects.filter(
            user=request.user, status=models.Basket.OPEN
        ).first()
        if not basket:
            return Response(
                {"error": "No open cart found"}, status=status.HTTP_400_BAD_REQUEST
            )

        if basket.is_empty():
            return Response(
                {"error": "Cart is empty"}, status=status.HTTP_400_BAD_REQUEST
            )

        billing_address_id = request.data.get("billing_address_id")
        shipping_address_id = request.data.get("shipping_address_id")

        if not billing_address_id or not shipping_address_id:
            return Response(
                {"error": "Both billing and shipping addresses are required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        billing_address = get_object_or_404(
            models.Address, pk=billing_address_id, user=request.user
        )
        shipping_address = get_object_or_404(
            models.Address, pk=shipping_address_id, user=request.user
        )

        order = basket.create_order(
            billing_address=billing_address, shipping_address=shipping_address
        )
        serializer = serializers.OrderSerializer(order, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)
