"""Admin registration for Report and Block models."""

from django.contrib import admin

from .models import Block, Report


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "reporter",
        "target_type",
        "target_id",
        "reason",
        "status",
        "created_at",
    )
    list_filter = ("status", "target_type", "created_at")
    search_fields = ("reporter__full_name", "reporter__email", "reason", "details")


@admin.register(Block)
class BlockAdmin(admin.ModelAdmin):
    list_display = ("id", "blocker", "blocked", "created_at")
    search_fields = ("blocker__full_name", "blocked__full_name")
