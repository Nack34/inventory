from rest_framework import serializers

from .models import Category, Product, StockMovement, Supplier


class CategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = ["id", "name"]


class SupplierSerializer(serializers.ModelSerializer):
    class Meta:
        model = Supplier
        fields = ["id", "name", "email", "phone"]


class ProductSerializer(serializers.ModelSerializer):
    category_name = serializers.CharField(source="category.name", read_only=True)
    supplier_name = serializers.CharField(source="supplier.name", read_only=True, default=None)
    is_low_stock = serializers.BooleanField(read_only=True)

    class Meta:
        model = Product
        fields = [
            "id",
            "sku",
            "name",
            "category",
            "category_name",
            "supplier",
            "supplier_name",
            "unit_price",
            "stock",
            "min_stock",
            "is_low_stock",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["stock", "created_at", "updated_at"]

    def to_internal_value(self, data):
        # Normalize the SKU before field validation, so the unique check sees the final value.
        if isinstance(data.get("sku"), str):
            data = {**data, "sku": data["sku"].strip().upper()}
        return super().to_internal_value(data)


class StockMovementSerializer(serializers.ModelSerializer):
    product_sku = serializers.CharField(source="product.sku", read_only=True)
    created_by = serializers.CharField(source="created_by.username", read_only=True, default=None)

    class Meta:
        model = StockMovement
        fields = [
            "id",
            "product",
            "product_sku",
            "kind",
            "quantity",
            "reason",
            "created_by",
            "created_at",
        ]
        read_only_fields = ["created_at"]
