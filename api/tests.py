from decimal import Decimal
from django.test import TestCase, Client
from rest_framework.test import APIClient
from .models import Product

class ProductApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.product = Product.objects.create(
            name="Teclado mecánico", price=Decimal("129.90"),
            stock=8, category=Product.Category.ELECTRONICS
        )

    def test_list_products(self):
        response = self.client.get("/api/products/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)

    def test_create_product(self):
        response = self.client.post("/api/products/", {
            "name": "Mouse inalámbrico", "price": "59.90",
            "stock": 12, "category": "electronics"
        }, format="json")
        self.assertEqual(response.status_code, 201)

    def test_health_endpoint(self):
        response = Client().get("/health/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
