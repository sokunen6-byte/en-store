from decimal import Decimal
import json
from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from main import models

User = get_user_model()


class TestAPIViews(TestCase):
    def setUp(self):
        self.client = APIClient()

    def test_api_root_status_works(self):
        """Test GET / returns service status and route map"""
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data.get("status"), "running")
        self.assertIn("api_routes", data)

    def test_products_api_returns_active(self):
        """Test GET /api/products/ only returns active products"""
        models.Product.objects.create(
            name="The cathedral and the bazaar",
            slug="cathedral-bazaar",
            price=Decimal("10.00"),
            active=True,
        )
        models.Product.objects.create(
            name="Inactive Book",
            slug="inactive-book",
            price=Decimal("5.00"),
            active=False,
        )
        response = self.client.get("/api/products/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["name"], "The cathedral and the bazaar")

    def test_products_api_filters_by_tag(self):
        """Test GET /api/products/?tag=opensource filters correctly"""
        p1 = models.Product.objects.create(
            name="Open Source Book",
            slug="open-source-book",
            price=Decimal("10.00"),
            active=True,
        )
        tag = models.ProductTag.objects.create(name="Open source", slug="opensource", active=True)
        p1.tags.add(tag)

        models.Product.objects.create(
            name="Windows Guide",
            slug="windows-guide",
            price=Decimal("12.00"),
            active=True,
        )

        response = self.client.get("/api/products/?tag=opensource")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["name"], "Open Source Book")

    def test_user_registration_api(self):
        """Test POST /api/auth/register/ registers a new user"""
        payload = {
            "email": "newuser@example.com",
            "password": "Password123!",
            "password_confirm": "Password123!",
            "first_name": "New",
            "last_name": "User",
        }
        response = self.client.post("/api/auth/register/", payload, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(User.objects.filter(email="newuser@example.com").exists())

    def test_user_jwt_login_api(self):
        """Test POST /api/auth/login/ returns JWT access and refresh tokens"""
        User.objects.create_user("jwtuser@example.com", "Password123!")
        payload = {
            "email": "jwtuser@example.com",
            "password": "Password123!",
        }
        response = self.client.post("/api/auth/login/", payload, format="json")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertIn("access", data)
        self.assertIn("refresh", data)

    def test_address_api_returns_only_owned(self):
        """Test GET /api/addresses/ returns only the authenticated user's addresses"""
        user1 = User.objects.create_user("user1@test.com", "pw432joij")
        user2 = User.objects.create_user("user2@test.com", "pw432joij")

        models.Address.objects.create(
            user=user1,
            name="John",
            address1="12 Stralz Ave",
            city="London",
            country="uk",
        )
        models.Address.objects.create(
            user=user2,
            name="Marc",
            address1="123 Deacon Rd",
            city="London",
            country="uk",
        )

        self.client.force_authenticate(user=user2)
        response = self.client.get("/api/addresses/")
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]["name"], "Marc")

    def test_address_api_create_stores_user(self):
        """Test POST /api/addresses/ assigns address to authenticated user"""
        user1 = User.objects.create_user("user1@test.com", "pw432joij")
        self.client.force_authenticate(user=user1)
        payload = {
            "name": "John Kercher",
            "address1": "1 Av St",
            "address2": "",
            "zip_code": "MA12GS",
            "city": "Manchester",
            "country": "uk",
        }
        response = self.client.post("/api/addresses/", payload, format="json")
        self.assertEqual(response.status_code, 201)
        self.assertTrue(models.Address.objects.filter(user=user1, name="John Kercher").exists())

    def test_basket_api_add_item_increments(self):
        """Test POST /api/basket/ adds items and increments quantity correctly"""
        user1 = User.objects.create_user("cartuser@test.com", "pw432joij")
        p = models.Product.objects.create(
            name="Backgammon",
            slug="backgammon",
            price=Decimal("15.00"),
            active=True,
        )
        self.client.force_authenticate(user=user1)

        # 1. First addition
        res1 = self.client.post("/api/basket/", {"product_id": p.id, "quantity": 1}, format="json")
        self.assertEqual(res1.status_code, 200)
        self.assertEqual(res1.json()["total_items"], 1)

        # 2. Second addition (increments quantity)
        res2 = self.client.post("/api/basket/", {"product_id": p.id, "quantity": 2}, format="json")
        self.assertEqual(res2.status_code, 200)
        self.assertEqual(res2.json()["total_items"], 3)

    def test_unauthenticated_user_cannot_add_to_basket(self):
        """Test guest/unauthenticated user can view but cannot add to basket (401)"""
        p = models.Product.objects.create(
            name="Silk Scarf",
            slug="silk-scarf",
            price=Decimal("25.00"),
            active=True,
        )
        # Guest can view
        view_res = self.client.get(f"/api/products/{p.id}/")
        self.assertEqual(view_res.status_code, 200)

        # Guest cannot add to basket
        add_res = self.client.post("/api/basket/", {"product_id": p.id, "quantity": 1}, format="json")
        self.assertEqual(add_res.status_code, 401)
        self.assertIn("Authentication required", add_res.json()["error"])
