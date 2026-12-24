from decimal import Decimal

from django.core.cache import cache
from django.test import TestCase
from rest_framework.test import APIClient

from main import models


class ProductReviewAPITests(TestCase):
    def setUp(self):
        cache.clear()
        self.client = APIClient()
        self.buyer = models.User.objects.create_user(
            email="buyer.secret@example.com",
            password="StrongPassword!2026",
            first_name="Sok",
            last_name="Dara",
        )
        self.nameless_user = models.User.objects.create_user(
            email="privateuser@secretdomain.com",
            password="StrongPassword!2026",
        )
        self.other_user = models.User.objects.create_user(
            email="other@example.com",
            password="StrongPassword!2026",
            first_name="Other",
            last_name="User",
        )
        self.staff = models.User.objects.create_superuser(
            email="staff@example.com",
            password="StrongPassword!2026",
        )
        self.product = models.Product.objects.create(
            name="Ceramic Pour-Over",
            slug="ceramic-pour-over",
            price=Decimal("42.00"),
            active=True,
            in_stock=True,
        )
        self.inactive_product = models.Product.objects.create(
            name="Discontinued Kettle",
            slug="discontinued-kettle",
            price=Decimal("60.00"),
            active=False,
            in_stock=True,
        )

        # Create a real order for self.buyer so verified_purchase=True
        order = models.Order.objects.create(
            user=self.buyer,
            billing_name="Sok Dara",
            billing_address1="123 St",
            billing_zip_code="12000",
            billing_city="Phnom Penh",
            billing_country="cam",
            shipping_name="Sok Dara",
            shipping_address1="123 St",
            shipping_zip_code="12000",
            shipping_city="Phnom Penh",
            shipping_country="cam",
        )
        models.OrderLine.objects.create(
            order=order,
            product=self.product,
            unit_price=self.product.price,
        )

    def test_empty_reviews_and_product_rating_defaults(self):
        res = self.client.get(f"/api/products/{self.product.id}/reviews/")
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data["average_rating"], 0.0)
        self.assertEqual(res.data["review_count"], 0)
        self.assertEqual(
            res.data["rating_breakdown"],
            {"5": 0, "4": 0, "3": 0, "2": 0, "1": 0},
        )
        self.assertIsNone(res.data["user_review"])
        self.assertEqual(res.data["results"], [])

        prod_res = self.client.get(f"/api/products/{self.product.id}/")
        self.assertEqual(prod_res.status_code, 200)
        self.assertEqual(prod_res.data["average_rating"], 0.0)
        self.assertEqual(prod_res.data["review_count"], 0)

    def test_create_review_verified_purchase_and_email_privacy(self):
        # Guest cannot post
        res_guest = self.client.post(
            f"/api/products/{self.product.id}/reviews/",
            {"rating": 5, "title": "Great", "comment": "Loved it"},
            format="json",
        )
        self.assertEqual(res_guest.status_code, 401)

        # Buyer -> verified_purchase=True, author_name uses full name
        self.client.force_authenticate(user=self.buyer)
        res1 = self.client.post(
            f"/api/products/{self.product.id}/reviews/",
            {"rating": 5, "title": "Superb quality", "comment": "Brews cleanly."},
            format="json",
        )
        self.assertEqual(res1.status_code, 201)
        self.assertTrue(res1.data["verified_purchase"])
        self.assertEqual(res1.data["author_name"], "Sok Dara")
        self.assertNotIn("@", res1.data["author_name"])
        self.assertTrue(res1.data["is_owner"])

        # Nameless non-buyer -> verified_purchase=False, generic author_name
        # so the reviewer's email address is never exposed.
        self.client.force_authenticate(user=self.nameless_user)
        res2 = self.client.post(
            f"/api/products/{self.product.id}/reviews/",
            {"rating": 4, "title": "", "comment": "Nice design."},
            format="json",
        )
        self.assertEqual(res2.status_code, 201)
        self.assertFalse(res2.data["verified_purchase"])
        self.assertEqual(res2.data["author_name"], "Customer")
        self.assertNotIn("privateuser", res2.data["author_name"])
        self.assertNotIn("@", res2.data["author_name"])

        # List endpoint summary & breakdown
        list_res = self.client.get(f"/api/products/{self.product.id}/reviews/")
        self.assertEqual(list_res.status_code, 200)
        self.assertEqual(list_res.data["average_rating"], 4.5)
        self.assertEqual(list_res.data["review_count"], 2)
        self.assertEqual(
            list_res.data["rating_breakdown"],
            {"5": 1, "4": 1, "3": 0, "2": 0, "1": 0},
        )
        self.assertIsNotNone(list_res.data["user_review"])
        self.assertEqual(list_res.data["user_review"]["id"], res2.data["id"])

        # Product list and detail reflect annotated average_rating & review_count
        list_prod_res = self.client.get("/api/products/")
        self.assertEqual(list_prod_res.status_code, 200)
        prod_item = next(p for p in list_prod_res.data if p["id"] == self.product.id)
        self.assertEqual(prod_item["average_rating"], 4.5)
        self.assertEqual(prod_item["review_count"], 2)

        detail_prod_res = self.client.get(f"/api/products/{self.product.id}/")
        self.assertEqual(detail_prod_res.status_code, 200)
        self.assertEqual(detail_prod_res.data["average_rating"], 4.5)
        self.assertEqual(detail_prod_res.data["review_count"], 2)

    def test_duplicate_review_inactive_product_and_rating_bounds(self):
        self.client.force_authenticate(user=self.buyer)

        # Rating bounds (0 and 6) rejected
        for bad_rating in (0, 6, -1):
            res = self.client.post(
                f"/api/products/{self.product.id}/reviews/",
                {"rating": bad_rating, "comment": "Test comment"},
                format="json",
            )
            self.assertEqual(res.status_code, 400)

        # Whitespace-only comment rejected
        res_blank = self.client.post(
            f"/api/products/{self.product.id}/reviews/",
            {"rating": 4, "comment": "   "},
            format="json",
        )
        self.assertEqual(res_blank.status_code, 400)

        # Inactive product rejected -> 400
        res_inactive = self.client.post(
            f"/api/products/{self.inactive_product.id}/reviews/",
            {"rating": 5, "comment": "Great"},
            format="json",
        )
        self.assertEqual(res_inactive.status_code, 400)

        # First review succeeds, duplicate review returns 400
        res_ok = self.client.post(
            f"/api/products/{self.product.id}/reviews/",
            {"rating": 5, "comment": "First review"},
            format="json",
        )
        self.assertEqual(res_ok.status_code, 201)

        res_dup = self.client.post(
            f"/api/products/{self.product.id}/reviews/",
            {"rating": 3, "comment": "Second review"},
            format="json",
        )
        self.assertEqual(res_dup.status_code, 400)

    def test_owner_only_patch_and_owner_or_staff_delete(self):
        review = models.ProductReview.objects.create(
            product=self.product,
            user=self.buyer,
            rating=3,
            title="Initial",
            comment="Initial comment",
            verified_purchase=True,
        )

        # Non-owner PATCH -> 403
        self.client.force_authenticate(user=self.other_user)
        res_other_patch = self.client.patch(
            f"/api/products/{self.product.id}/reviews/{review.id}/",
            {"rating": 1, "comment": "Hacked"},
            format="json",
        )
        self.assertEqual(res_other_patch.status_code, 403)

        # Non-owner DELETE -> 403
        res_other_del = self.client.delete(
            f"/api/products/{self.product.id}/reviews/{review.id}/"
        )
        self.assertEqual(res_other_del.status_code, 403)

        # Owner PATCH -> 200
        self.client.force_authenticate(user=self.buyer)
        res_patch = self.client.patch(
            f"/api/products/{self.product.id}/reviews/{review.id}/",
            {"rating": 5, "title": "Updated", "comment": "Even better after a week."},
            format="json",
        )
        self.assertEqual(res_patch.status_code, 200)
        self.assertEqual(res_patch.data["rating"], 5)
        self.assertEqual(res_patch.data["title"], "Updated")
        review.refresh_from_db()
        self.assertEqual(review.rating, 5)

        # Staff DELETE -> 204
        self.client.force_authenticate(user=self.staff)
        res_staff_del = self.client.delete(
            f"/api/products/{self.product.id}/reviews/{review.id}/"
        )
        self.assertEqual(res_staff_del.status_code, 204)
        self.assertFalse(models.ProductReview.objects.filter(pk=review.id).exists())

        # Owner DELETE -> 204
        review2 = models.ProductReview.objects.create(
            product=self.product,
            user=self.buyer,
            rating=4,
            comment="Another review",
        )
        self.client.force_authenticate(user=self.buyer)
        res_owner_del = self.client.delete(
            f"/api/products/{self.product.id}/reviews/{review2.id}/"
        )
        self.assertEqual(res_owner_del.status_code, 204)
        self.assertFalse(models.ProductReview.objects.filter(pk=review2.id).exists())
