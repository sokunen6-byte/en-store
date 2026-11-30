from decimal import Decimal
from django.test import TestCase
from main import models


class TestModel(TestCase):
    def test_active_manager_works(self):
        # បង្កើតទិន្នន័យតេស្ត
        models.Product.objects.create(
            name="The cathedral and the bazaar",
            price=Decimal("10.00"),
        )
        models.Product.objects.create(
            name="Pride and Prejudice",
            price=Decimal("2.00"),
        )
        models.Product.objects.create(
            name="A Tale of Two Cities",
            price=Decimal("2.00"),
            active=False,
        )
        self.assertEqual(len(models.Product.objects.active()), 2)
        # --- Pages 107 - 110: Test create_order ---
    def test_create_order_works(self):
        # 1. Create products (Page 107)
        p1 = models.Product.objects.create(
            name="The cathedral and the bazaar",
            slug="cathedral-bazaar",
            price=Decimal("10.00"),
        )
        p2 = models.Product.objects.create(
            name="Pride and Prejudice",
            slug="pride-prejudice",
            price=Decimal("2.00"),
        )

        # 2. Create user and addresses (Pages 107 & 108)
        user1 = models.User.objects.create_user("user1@test.com", "pw432joij")
        billing = models.Address.objects.create(
            user=user1,
            name="John Kimball",
            address1="127 Strudel road",
            city="London",
            country="uk",
        )
        shipping = models.Address.objects.create(
            user=user1,
            name="John Kimball",
            address1="123 Deacon road",
            city="London",
            country="uk",
        )

        # 3. Create basket and add products (Page 108)
        basket = models.Basket.objects.create(user=user1)
        models.BasketLine.objects.create(basket=basket, product=p1)
        models.BasketLine.objects.create(basket=basket, product=p2)

        # 4. Run create_order and verify logging (Page 109)
        with self.assertLogs("main.models", level="INFO") as cm:
            order = basket.create_order(billing, shipping)

        self.assertGreaterEqual(len(cm.output), 1)

        # 5. Verify order details and addresses (Page 109)
        order.refresh_from_db()
        self.assertEqual(order.user, user1)
        self.assertEqual(order.billing_address1, "127 Strudel road")
        self.assertEqual(order.shipping_address1, "123 Deacon road")

        # 6. Verify order lines (Page 110)
        self.assertEqual(order.lines.all().count(), 2)
        lines = order.lines.all()
        self.assertEqual(lines[0].product, p1)
        self.assertEqual(lines[1].product, p2)