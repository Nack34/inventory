from django.db.models import DecimalField, ExpressionWrapper, F, ProtectedError, Sum
from django_filters import rest_framework as filters
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import Category, Product, StockMovement, Supplier
from .serializers import (
    CategorySerializer,
    ProductSerializer,
    StockMovementSerializer,
    SupplierSerializer,
)
from .services import InsufficientStock, register_movement


class ProtectedDeleteMixin:
    """Answer 409 instead of crashing when a row is still referenced (on_delete=PROTECT)."""

    def destroy(self, request, *args, **kwargs):
        try:
            return super().destroy(request, *args, **kwargs)
        except ProtectedError:
            return Response(
                {"detail": "This record is in use by products and can't be deleted."},
                status=status.HTTP_409_CONFLICT,
            )


class CategoryViewSet(ProtectedDeleteMixin, viewsets.ModelViewSet):
    queryset = Category.objects.all()
    serializer_class = CategorySerializer
    search_fields = ["name"]


class SupplierViewSet(viewsets.ModelViewSet):
    queryset = Supplier.objects.all()
    serializer_class = SupplierSerializer
    search_fields = ["name", "email"]


class ProductFilter(filters.FilterSet):
    low_stock = filters.BooleanFilter(method="filter_low_stock")
    min_price = filters.NumberFilter(field_name="unit_price", lookup_expr="gte")
    max_price = filters.NumberFilter(field_name="unit_price", lookup_expr="lte")

    class Meta:
        model = Product
        fields = ["category", "supplier"]

    def filter_low_stock(self, queryset, name, value):
        condition = {"stock__lte": F("min_stock")}
        return queryset.filter(**condition) if value else queryset.exclude(**condition)


class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.select_related("category", "supplier")
    serializer_class = ProductSerializer
    filterset_class = ProductFilter
    search_fields = ["sku", "name"]
    ordering_fields = ["name", "sku", "stock", "unit_price", "updated_at"]


class StockMovementViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    viewsets.GenericViewSet,
):
    """Movements are an audit log: they can be created and read, never edited or deleted."""

    queryset = StockMovement.objects.select_related("product", "created_by")
    serializer_class = StockMovementSerializer
    filterset_fields = ["product", "kind"]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            movement = register_movement(
                product=serializer.validated_data["product"],
                kind=serializer.validated_data["kind"],
                quantity=serializer.validated_data["quantity"],
                reason=serializer.validated_data.get("reason", ""),
                user=request.user,
            )
        except InsufficientStock as exc:
            raise ValidationError({"quantity": [str(exc)]}) from exc
        return Response(self.get_serializer(movement).data, status=status.HTTP_201_CREATED)


@api_view(["GET"])
def summary(request):
    value = ExpressionWrapper(
        F("stock") * F("unit_price"), output_field=DecimalField(max_digits=18, decimal_places=2)
    )
    totals = Product.objects.aggregate(units=Sum("stock"), value=Sum(value))
    return Response(
        {
            "products": Product.objects.count(),
            "units_in_stock": totals["units"] or 0,
            "inventory_value": f"{totals['value'] or 0:.2f}",
            "low_stock_products": Product.objects.filter(stock__lte=F("min_stock")).count(),
        }
    )
