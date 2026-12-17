from decimal import Decimal
from io import BytesIO
from unittest.mock import patch

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.db import IntegrityError
from django.test import TestCase
from PIL import Image
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import AccessToken, RefreshToken

from main import models


def _make_image_file(name="test.png", fmt="PNG", mode="RGB", size=(40, 40)):
    buf = BytesIO()
    Image.new(mode, size, color=(200, 100, 50)).save(buf, format=fmt)
    buf.seek(0)
    content_type = f"image/{fmt.lower()}"
    return SimpleUploadedFile(name, buf.read(), content_type=content_type)


class EnStoreAPITests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.user = models.User.objects.create_user(
            email="alice@example.com",
            password="StrongPassword!2026",
            first_name="Alice",
            last_name="Tester",
        )
        self.other_user = models.User.objects.create_user(
            email="bob@example.com",
            password="StrongPassword!2026",
        )
        self.staff = models.User.objects.create_superuser(
            email="admin@example.com",
            password="StrongPassword!2026",
        )
        self.product = models.Product.objects.create(
            name="Espresso Cup",
            slug="espresso-cup",
            price=Decimal("25.00"),
            active=True,
            in_stock=True,
        )
        self.out_of_stock_product = models.Product.objects.create(
            name="Sold Out Mug",
            slug="sold-out-mug",
            price=Decimal("15.00"),
            active=True,
            in_stock=False,
        )
        self.inactive_product = models.Product.objects.create(
            name="Archived Bowl",
            slug="archived-bowl",
            price=Decimal("30.00"),
            active=False,
            in_stock=True,
        )
        self.address = models.Address.objects.create(
            user=self.user,
            name="Alice Tester",
            address1="123 Main St",
            zip_code="12000",
            city="Phnom Penh",
            country="cam",
        )

    # ── Auth & Registration ───────────────────────────────────────

    def test_register_rejects_weak_password(self):
        res = self.client.post(
            "/api/auth/register/",
            {"email": "weak@example.com", "password": "password123"},
            format="json",
        )
        self.assertEqual(res.status_code, 400)
        self.assertIn("password", res.data)

    def test_register_accepts_strong_password(self):
        res = self.client.post(
            "/api/auth/register/",
            {
                "email": "newuser@example.com",
                "password": "VeryStrong#Password99",
                "first_name": "New",
                "last_name": "User",
            },
            format="json",
        )
        self.assertEqual(res.status_code, 201)
        self.assertTrue(models.User.objects.filter(email="newuser@example.com").exists())

    def test_login_remember_me_parsing_and_lifetimes(self):
        # String "false" must NOT be treated as truthy
        res_false = self.client.post(
            "/api/auth/login/",
            {
                "email": "alice@example.com",
                "password": "StrongPassword!2026",
                "remember_me": "false",
            },
            format="json",
        )
        self.assertEqual(res_false.status_code, 200)
        access = AccessToken(res_false.data["access"])
        refresh_false = RefreshToken(res_false.data["refresh"])
        self.assertAlmostEqual(access["exp"] - access["iat"], 30 * 60, delta=2)
        self.assertAlmostEqual(refresh_false["exp"] - refresh_false["iat"], 7 * 24 * 3600, delta=2)

        res_true = self.client.post(
            "/api/auth/login/",
            {
                "email": "alice@example.com",
                "password": "StrongPassword!2026",
                "remember_me": True,
            },
            format="json",
        )
        self.assertEqual(res_true.status_code, 200)
        refresh_true = RefreshToken(res_true.data["refresh"])
        self.assertAlmostEqual(refresh_true["exp"] - refresh_true["iat"], 30 * 24 * 3600, delta=2)

    # ── Basket & IDOR Protection ──────────────────────────────────

    def test_anonymous_basket_get_does_not_create_db_row(self):
        initial_count = models.Basket.objects.count()
        res = self.client.get("/api/basket/")
        self.assertEqual(res.status_code, 200)
        self.assertIsNone(res.data["id"])
        self.assertEqual(res.data["total_items"], 0)
        self.assertEqual(res.data["lines"], [])
        self.assertEqual(models.Basket.objects.count(), initial_count)

    def test_basket_add_rejects_invalid_and_unavailable_items(self):
        self.client.force_authenticate(user=self.user)

        for payload in [
            {"product_id": "abc", "quantity": 1},
            {"product_id": self.product.id, "quantity": 0},
            {"product_id": self.product.id, "quantity": -3},
            {"product_id": self.product.id, "quantity": "not-an-int"},
            {"product_id": self.product.id, "quantity": 100},
            {"product_id": self.out_of_stock_product.id, "quantity": 1},
            {"product_id": self.inactive_product.id, "quantity": 1},
        ]:
            res = self.client.post("/api/basket/", payload, format="json")
            self.assertEqual(res.status_code, 400, f"Expected 400 for {payload}")

    def test_basket_item_detail_enforces_auth_ownership_and_open_status(self):
        basket = models.Basket.objects.create(user=self.user, status=models.Basket.OPEN)
        line = models.BasketLine.objects.create(
            basket=basket, product=self.product, quantity=2
        )

        # Unauthenticated -> 401
        res_anon = self.client.patch(
            f"/api/basket/items/{line.id}/", {"quantity": 5}, format="json"
        )
        self.assertEqual(res_anon.status_code, 401)

        # Another user (IDOR) -> 404
        self.client.force_authenticate(user=self.other_user)
        res_other_patch = self.client.patch(
            f"/api/basket/items/{line.id}/", {"quantity": 5}, format="json"
        )
        self.assertEqual(res_other_patch.status_code, 404)
        res_other_del = self.client.delete(f"/api/basket/items/{line.id}/")
        self.assertEqual(res_other_del.status_code, 404)

        # Owner with invalid quantity -> 400
        self.client.force_authenticate(user=self.user)
        res_bad = self.client.patch(
            f"/api/basket/items/{line.id}/", {"quantity": "abc"}, format="json"
        )
        self.assertEqual(res_bad.status_code, 400)

        # Owner valid update -> 200
        res_ok = self.client.patch(
            f"/api/basket/items/{line.id}/", {"quantity": 4}, format="json"
        )
        self.assertEqual(res_ok.status_code, 200)
        line.refresh_from_db()
        self.assertEqual(line.quantity, 4)

        # Submitted basket cannot be mutated -> 404
        basket.status = models.Basket.SUBMITTED
        basket.save(update_fields=["status"])
        res_sub = self.client.patch(
            f"/api/basket/items/{line.id}/", {"quantity": 1}, format="json"
        )
        self.assertEqual(res_sub.status_code, 404)

    def test_basket_line_unique_constraint(self):
        basket = models.Basket.objects.create(user=self.user, status=models.Basket.OPEN)
        models.BasketLine.objects.create(basket=basket, product=self.product, quantity=1)
        with self.assertRaises(IntegrityError):
            models.BasketLine.objects.create(basket=basket, product=self.product, quantity=1)

    # ── Checkout & Order Price Snapshot ───────────────────────────

    def test_checkout_validates_inputs_stock_and_snapshots_price(self):
        self.client.force_authenticate(user=self.user)

        # Non-integer address IDs -> 400 (no 500)
        res_bad = self.client.post(
            "/api/orders/checkout/",
            {"billing_address_id": "abc", "shipping_address_id": self.address.id},
            format="json",
        )
        self.assertEqual(res_bad.status_code, 400)

        # Add item to basket
        res_add = self.client.post(
            "/api/basket/",
            {"product_id": self.product.id, "quantity": 2},
            format="json",
        )
        self.assertEqual(res_add.status_code, 200)

        # If product goes out of stock before checkout -> 400
        self.product.in_stock = False
        self.product.save(update_fields=["in_stock"])
        res_oos = self.client.post(
            "/api/orders/checkout/",
            {
                "billing_address_id": self.address.id,
                "shipping_address_id": self.address.id,
            },
            format="json",
        )
        self.assertEqual(res_oos.status_code, 400)

        # Restore stock and complete checkout -> 201
        self.product.in_stock = True
        self.product.save(update_fields=["in_stock"])
        res_ok = self.client.post(
            "/api/orders/checkout/",
            {
                "billing_address_id": self.address.id,
                "shipping_address_id": self.address.id,
            },
            format="json",
        )
        self.assertEqual(res_ok.status_code, 201)
        self.assertEqual(len(res_ok.data["lines"]), 2)
        self.assertEqual(res_ok.data["lines"][0]["unit_price"], "25.00")

        # Price change later must not alter historical order unit_price
        self.product.price = Decimal("99.00")
        self.product.save(update_fields=["price"])
        res_orders = self.client.get("/api/orders/")
        self.assertEqual(res_orders.status_code, 200)
        self.assertEqual(res_orders.data[0]["lines"][0]["unit_price"], "25.00")

        # Duplicate checkout on submitted basket -> 400
        res_dup = self.client.post(
            "/api/orders/checkout/",
            {
                "billing_address_id": self.address.id,
                "shipping_address_id": self.address.id,
            },
            format="json",
        )
        self.assertEqual(res_dup.status_code, 400)

    # ── Image Upload Validation & Thumbnail Signal ────────────────

    def test_product_image_upload_validation_and_thumbnail_signal(self):
        self.client.force_authenticate(user=self.staff)

        # Invalid file -> 400 (no 500)
        bad_file = SimpleUploadedFile("evil.txt", b"not-an-image", content_type="text/plain")
        res_bad = self.client.post(
            f"/api/products/{self.product.id}/images/",
            {"image": bad_file},
            format="multipart",
        )
        self.assertEqual(res_bad.status_code, 400)

        # Valid RGB PNG -> 201 and .jpg thumbnail
        png_file = _make_image_file(name="cup.png", fmt="PNG", mode="RGB")
        res_ok = self.client.post(
            f"/api/products/{self.product.id}/images/",
            {"image": png_file},
            format="multipart",
        )
        self.assertEqual(res_ok.status_code, 201)
        img_obj = models.ProductImage.objects.get(pk=res_ok.data["id"])
        self.assertTrue(img_obj.thumbnail.name.endswith(".jpg"))

        # Re-saving without changing image must NOT regenerate thumbnail
        with patch("main.signals.Image.open") as mock_open:
            img_obj.save()
            mock_open.assert_not_called()

        img_obj.thumbnail.delete(save=False)
        img_obj.image.delete(save=False)
