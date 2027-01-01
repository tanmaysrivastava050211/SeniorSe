"""Admin registration for User and EmailOTP models."""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin

from .models import EmailOTP, User


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    ordering = ("-created_at",)
    list_display = (
        "id",
        "unique_id",
        "full_name",
        "mobile_number",
        "college",
        "role",
        "is_email_verified",
        "is_banned",
        "is_active",
    )
    list_filter = ("role", "is_email_verified", "is_banned", "college")
    search_fields = ("unique_id", "full_name", "email", "mobile_number")
    readonly_fields = ("unique_id", "created_at", "updated_at")
    fieldsets = (
        (None, {"fields": ("unique_id", "email", "mobile_number", "password")}),
        (
            "Profile",
            {
                "fields": (
                    "full_name",
                    "college",
                    "hostel_or_dept",
                    "study_year",
                    "avatar",
                    "trust_score",
                )
            },
        ),
        (
            "Status & Role",
            {
                "fields": (
                    "role",
                    "is_email_verified",
                    "is_banned",
                    "is_active",
                    "is_staff",
                    "is_superuser",
                )
            },
        ),
    )
    add_fieldsets = (
        (
            None,
            {
                "classes": ("wide",),
                "fields": (
                    "email",
                    "full_name",
                    "college",
                    "password1",
                    "password2",
                    "role",
                    "is_email_verified",
                ),
            },
        ),
    )


@admin.register(EmailOTP)
class EmailOTPAdmin(admin.ModelAdmin):
    list_display = ("user", "purpose", "expires_at", "attempts", "consumed_at")
    list_filter = ("purpose",)
    readonly_fields = ("code_hash", "created_at", "updated_at")
