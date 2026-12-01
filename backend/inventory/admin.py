from django.contrib import admin

from .models import Category, Product, StockMovement, Supplier

admin.site.register(Category)
admin.site.register(Supplier)


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ["sku", "name", "category", "stock", "min_stock", "unit_price"]
    list_filter = ["category"]
    search_fields = ["sku", "name"]
    readonly_fields = ["stock"]


@admin.register(StockMovement)
class StockMovementAdmin(admin.ModelAdmin):
    list_display = ["created_at", "product", "kind", "quantity", "created_by"]
    list_filter = ["kind"]

    def has_change_permission(self, request, obj=None):
        return False  # movements are an audit log
