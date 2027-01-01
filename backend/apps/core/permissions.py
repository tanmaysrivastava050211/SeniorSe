"""Custom DRF permissions for CampKart."""

from __future__ import annotations

from typing import TYPE_CHECKING

from rest_framework.permissions import BasePermission

if TYPE_CHECKING:
    from rest_framework.request import Request
    from rest_framework.views import APIView


class IsVerifiedStudent(BasePermission):
    """Allow access only to authenticated, email-verified, non-banned users."""

    message = "You must be logged in with a verified college email."

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        return bool(
            user
            and user.is_authenticated
            and getattr(user, "is_email_verified", False)
            and not getattr(user, "is_banned", False)
            and getattr(user, "is_active", False)
        )


class IsModeratorOrAdmin(BasePermission):
    """Allow access only to verified moderators or admins."""

    message = "Moderator permissions required."

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        if not (
            user
            and user.is_authenticated
            and getattr(user, "is_email_verified", False)
        ):
            return False
        return (
            getattr(user, "role", "") in ("moderator", "admin") or user.is_staff
        )


class IsAdminOnly(BasePermission):
    """Allow access strictly to SeniorSe administrators."""

    message = "Administrator privileges required."

    def has_permission(self, request: Request, view: APIView) -> bool:
        user = request.user
        if not (user and user.is_authenticated):
            return False
        return bool(
            getattr(user, "role", "") == "admin"
            or user.is_staff
            or user.is_superuser
        )
