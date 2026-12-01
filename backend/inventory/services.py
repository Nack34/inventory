"""Business rules that change stock. Kept out of views so they can be reused and tested directly."""

from django.db import transaction
from django.db.models import F

from .models import Product, StockMovement


class InsufficientStock(Exception):
    def __init__(self, available: int, requested: int):
        self.available = available
        self.requested = requested
        super().__init__(f"Only {available} units available, {requested} requested")


@transaction.atomic
def register_movement(
    *, product: Product, kind: str, quantity: int, reason: str = "", user=None
) -> StockMovement:
    # Lock the product row so two concurrent "OUT" movements can't both pass the check.
    locked = Product.objects.select_for_update().get(pk=product.pk)
    if kind == StockMovement.Kind.OUT and locked.stock < quantity:
        raise InsufficientStock(available=locked.stock, requested=quantity)

    delta = quantity if kind == StockMovement.Kind.IN else -quantity
    Product.objects.filter(pk=locked.pk).update(stock=F("stock") + delta)

    return StockMovement.objects.create(
        product=locked, kind=kind, quantity=quantity, reason=reason, created_by=user
    )
