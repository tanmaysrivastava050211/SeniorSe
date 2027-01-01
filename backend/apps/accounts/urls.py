"""URL routing for accounts and colleges API endpoints."""

from django.urls import path

from apps.colleges.views import CollegeListView

from .views import (
    LoginView,
    LogoutView,
    MeView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    PublicUserProfileView,
    RefreshTokenCookieView,
    RegisterView,
    ResendOTPView,
    VerifyOTPView,
)
from .views_admin import (
    AdminListingActionView,
    AdminListingListView,
    AdminOrderListView,
    AdminUserDetailView,
    AdminUserListView,
)

urlpatterns = [
    path("colleges/", CollegeListView.as_view(), name="college-list"),
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/verify-otp/", VerifyOTPView.as_view(), name="auth-verify-otp"),
    path("auth/resend-otp/", ResendOTPView.as_view(), name="auth-resend-otp"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/refresh/", RefreshTokenCookieView.as_view(), name="auth-refresh"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path(
        "auth/password-reset/",
        PasswordResetRequestView.as_view(),
        name="auth-password-reset",
    ),
    path(
        "auth/password-reset/confirm/",
        PasswordResetConfirmView.as_view(),
        name="auth-password-reset-confirm",
    ),
    path("me/", MeView.as_view(), name="me"),
    path(
        "users/<int:user_id>/",
        PublicUserProfileView.as_view(),
        name="public-user-profile",
    ),
    # SeniorSe Administrator Management Endpoints
    path("admin/users/", AdminUserListView.as_view(), name="admin-user-list"),
    path(
        "admin/users/<int:user_id>/",
        AdminUserDetailView.as_view(),
        name="admin-user-detail",
    ),
    path(
        "admin/listings/",
        AdminListingListView.as_view(),
        name="admin-listing-list",
    ),
    path(
        "admin/listings/<int:listing_id>/",
        AdminListingActionView.as_view(),
        name="admin-listing-action",
    ),
    path(
        "admin/orders/",
        AdminOrderListView.as_view(),
        name="admin-order-list",
    ),
]
