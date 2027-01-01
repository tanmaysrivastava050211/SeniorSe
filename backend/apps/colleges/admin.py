"""Admin registration for College model."""

from django.contrib import admin

from .models import College


@admin.register(College)
class CollegeAdmin(admin.ModelAdmin):
    list_display = ("name", "email_domain", "city", "state", "is_active", "created_at")
    list_filter = ("is_active", "state")
    search_fields = ("name", "email_domain", "city")
    prepopulated_fields = {"slug": ("name",)}
