"""Admin registration for Boost and Sponsor models."""

from django.contrib import admin

from .models import Boost, Sponsor


@admin.register(Boost)
class BoostAdmin(admin.ModelAdmin):
    list_display = ("id", "listing", "plan", "amount", "status", "ends_at")
    list_filter = ("plan", "status")


@admin.register(Sponsor)
class SponsorAdmin(admin.ModelAdmin):
    list_display = ("id", "name", "placement", "college", "impressions", "clicks", "is_active")
    list_filter = ("placement", "is_active", "college")
    search_fields = ("name", "link_url")
