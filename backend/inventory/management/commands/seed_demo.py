from decimal import Decimal

from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand

from inventory.models import Category, Product, StockMovement, Supplier
from inventory.services import register_movement

PRODUCTS = [
    ("KB-001", "Mechanical keyboard", "Peripherals", "TecnoSur", "45000.00", 25, 5),
    ("MS-002", "Wireless mouse", "Peripherals", "TecnoSur", "12000.00", 3, 10),
    ("MN-003", '27" monitor', "Displays", "Pantallas SA", "320000.00", 8, 2),
    ("CB-004", "USB-C cable 1m", "Accessories", "Cables del Plata", "3500.00", 120, 30),
    ("HD-005", "Headset with mic", "Peripherals", "TecnoSur", "28000.00", 0, 4),
]


class Command(BaseCommand):
    help = "Create a demo user (demo / demo12345) and sample inventory data."

    def handle(self, *args, **options):
        User = get_user_model()
        user, created = User.objects.get_or_create(username="demo", defaults={"is_staff": True})
        if created:
            user.set_password("demo12345")
            user.save()

        for sku, name, category, supplier, price, stock, min_stock in PRODUCTS:
            product, made = Product.objects.get_or_create(
                sku=sku,
                defaults={
                    "name": name,
                    "category": Category.objects.get_or_create(name=category)[0],
                    "supplier": Supplier.objects.get_or_create(name=supplier)[0],
                    "unit_price": Decimal(price),
                    "min_stock": min_stock,
                },
            )
            if made and stock:
                register_movement(
                    product=product,
                    kind=StockMovement.Kind.IN,
                    quantity=stock,
                    reason="Initial stock",
                    user=user,
                )
        self.stdout.write(self.style.SUCCESS("Demo data ready. Log in with demo / demo12345"))
