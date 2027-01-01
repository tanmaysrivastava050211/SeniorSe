"""Admin registration for Order and Payment models."""

from django.contrib import admin

from .models import Order


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "listing",
        "buyer",
        "seller",
        "amount",
        "seller_payout",
        "status",
        "created_at",
    )
    list_filter = ("status", "created_at")
    search_fields = (
        "listing__title",
        "buyer__email",
        "seller__email",
        "buyer__full_name",
        "seller__full_name",
    )
    readonly_fields = ("handover_code_hash", "created_at", "updated_at")
