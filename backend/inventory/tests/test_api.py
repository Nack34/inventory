from decimal import Decimal

import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from inventory.models import Category, Product, StockMovement, Supplier


@pytest.fixture
def user(db):
    return get_user_model().objects.create_user("ana", password="s3cret-pass-123")


@pytest.fixture
def client(user):
    api = APIClient()
    api.force_authenticate(user)
    return api


@pytest.fixture
def category(db):
    return Category.objects.create(name="Peripherals")


@pytest.fixture
def product(category):
    return Product.objects.create(
        sku="KB-001", name="Keyboard", category=category, unit_price=Decimal("100.00"), min_stock=5
    )


def move(client, product, kind, quantity, reason=""):
    return client.post(
        "/api/movements/",
        {"product": product.id, "kind": kind, "quantity": quantity, "reason": reason},
        format="json",
    )


def test_requires_authentication(db):
    assert APIClient().get("/api/products/").status_code == 401


def test_login_returns_jwt_pair(user):
    response = APIClient().post(
        "/api/auth/token/", {"username": "ana", "password": "s3cret-pass-123"}, format="json"
    )
    assert response.status_code == 200
    token = response.json()["access"]

    api = APIClient()
    api.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
    assert api.get("/api/products/").status_code == 200


def test_create_product_normalizes_sku_and_starts_at_zero_stock(client, category):
    response = client.post(
        "/api/products/",
        {
            "sku": " ab-9 ",
            "name": "Cable",
            "category": category.id,
            "unit_price": "10.50",
            "stock": 999,
        },
        format="json",
    )
    assert response.status_code == 201, response.json()
    body = response.json()
    assert body["sku"] == "AB-9"
    assert body["stock"] == 0  # stock can't be set directly
    assert body["category_name"] == "Peripherals"


def test_duplicate_sku_is_rejected(client, product, category):
    response = client.post(
        "/api/products/",
        {"sku": "kb-001", "name": "Other", "category": category.id, "unit_price": "1"},
        format="json",
    )
    assert response.status_code == 400
    assert "sku" in response.json()


def test_negative_price_is_rejected(client, category):
    response = client.post(
        "/api/products/",
        {"sku": "X1", "name": "X", "category": category.id, "unit_price": "-1"},
        format="json",
    )
    assert response.status_code == 400


def test_stock_in_and_out_updates_stock_and_logs_user(client, product, user):
    assert move(client, product, "IN", 10, "Purchase").status_code == 201
    response = move(client, product, "OUT", 4, "Sale")
    assert response.status_code == 201
    assert response.json()["created_by"] == "ana"

    product.refresh_from_db()
    assert product.stock == 6
    assert StockMovement.objects.count() == 2


def test_cannot_take_out_more_than_available(client, product):
    move(client, product, "IN", 3)
    response = move(client, product, "OUT", 5)
    assert response.status_code == 400
    assert "Only 3 units available" in response.json()["quantity"][0]
    product.refresh_from_db()
    assert product.stock == 3


def test_zero_quantity_is_rejected(client, product):
    assert move(client, product, "IN", 0).status_code == 400


def test_movements_are_append_only(client, product):
    movement_id = move(client, product, "IN", 1).json()["id"]
    assert client.delete(f"/api/movements/{movement_id}/").status_code == 405
    assert client.patch(f"/api/movements/{movement_id}/", {"quantity": 50}).status_code == 405


def test_product_filters(client, category):
    supplier = Supplier.objects.create(name="TecnoSur")
    low = Product.objects.create(
        sku="A", name="Mouse", category=category, unit_price=5, min_stock=10, supplier=supplier
    )
    ok = Product.objects.create(sku="B", name="Monitor", category=category, unit_price=500)
    move(client, ok, "IN", 50)

    def skus(query):
        return [p["sku"] for p in client.get(f"/api/products/?{query}").json()["results"]]

    assert skus("low_stock=true") == [low.sku]
    assert skus("low_stock=false") == [ok.sku]
    assert skus("search=moni") == [ok.sku]
    assert skus(f"supplier={supplier.id}") == [low.sku]
    assert skus("min_price=100") == [ok.sku]
    assert skus("ordering=-stock") == ["B", "A"]


def test_summary_report(client, category):
    a = Product.objects.create(sku="A", name="A", category=category, unit_price="2.50", min_stock=1)
    b = Product.objects.create(
        sku="B", name="B", category=category, unit_price="10.00", min_stock=100
    )
    move(client, a, "IN", 4)
    move(client, b, "IN", 3)

    assert client.get("/api/reports/summary/").json() == {
        "products": 2,
        "units_in_stock": 7,
        "inventory_value": "40.00",
        "low_stock_products": 1,
    }


def test_category_in_use_cannot_be_deleted(client, product, category):
    response = client.delete(f"/api/categories/{category.id}/")
    assert response.status_code == 409
    assert Category.objects.filter(pk=category.pk).exists()


def test_unused_category_can_be_deleted(client):
    category = Category.objects.create(name="Empty")
    assert client.delete(f"/api/categories/{category.id}/").status_code == 204


def test_seed_demo_is_idempotent(db):
    from django.core.management import call_command

    call_command("seed_demo", verbosity=0)
    call_command("seed_demo", verbosity=0)
    assert Product.objects.count() == 5
    assert Product.objects.get(sku="KB-001").stock == 25
    assert StockMovement.objects.count() == 4  # HD-005 starts at 0, so no movement
