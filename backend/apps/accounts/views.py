"""Thin views for authentication, OTP verification, and student profiles."""

from django.conf import settings
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.exceptions import TokenError
from rest_framework_simplejwt.tokens import RefreshToken

from apps.core.exceptions import DomainError
from apps.core.permissions import IsVerifiedStudent
from apps.core.throttles import AuthRateThrottle, OTPRateThrottle

from .models import User
from .serializers import (
    LoginSerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    RegisterSerializer,
    ResendOTPSerializer,
    UserProfileSerializer,
    VerifyOTPSerializer,
)
from .services import (
    authenticate_student,
    confirm_password_reset,
    delete_student_account,
    register_student,
    request_password_reset,
    resend_verification_otp,
    verify_email_otp,
)

REFRESH_COOKIE_NAME = "campkart_refresh"
REFRESH_COOKIE_PATH = "/api/v1/auth/"


def _set_refresh_cookie(response: Response, refresh_token: str) -> None:
    """Attach the refresh token as an httpOnly cookie."""
    max_age = int(settings.JWT_REFRESH_DAYS) * 24 * 60 * 60
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        max_age=max_age,
        httponly=True,
        secure=not settings.DEBUG,
        samesite="Lax",
        path=REFRESH_COOKIE_PATH,
    )


def _clear_refresh_cookie(response: Response) -> None:
    """Delete the httpOnly refresh token cookie."""
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        path=REFRESH_COOKIE_PATH,
        samesite="Lax",
    )


class RegisterView(APIView):
    """POST /api/v1/auth/register/ — Register with an active college email."""

    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request: Request) -> Response:
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user = register_student(
            full_name=data["full_name"],
            email=data["email"],
            mobile_number=data["mobile_number"],
            college_id=data["college_id"],
            password=data["password"],
            hostel_or_dept=data.get("hostel_or_dept", ""),
            study_year=data.get("study_year"),
        )
        return Response(
            {
                "message": "Verification OTP sent to your college email.",
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class VerifyOTPView(APIView):
    """POST /api/v1/auth/verify-otp/ — Verify 6-digit OTP and issue tokens."""

    permission_classes = [AllowAny]
    throttle_classes = [OTPRateThrottle]

    def post(self, request: Request) -> Response:
        serializer = VerifyOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user, access_token, refresh_token = verify_email_otp(
            email=data["email"],
            code=data["code"],
        )
        response = Response(
            {
                "access": access_token,
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        _set_refresh_cookie(response, refresh_token)
        return response


class ResendOTPView(APIView):
    """POST /api/v1/auth/resend-otp/ — Resend OTP (1 per 30 mins per email)."""

    permission_classes = [AllowAny]
    throttle_classes = [OTPRateThrottle]

    def post(self, request: Request) -> Response:
        serializer = ResendOTPSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        resend_verification_otp(email=serializer.validated_data["email"])
        return Response(
            {"message": "A new 6-digit OTP has been sent to your college email."},
            status=status.HTTP_200_OK,
        )


class LoginView(APIView):
    """POST /api/v1/auth/login/ — Authenticate verified student."""

    permission_classes = [AllowAny]
    throttle_classes = [AuthRateThrottle]

    def post(self, request: Request) -> Response:
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data

        user, access_token, refresh_token = authenticate_student(
            email=data["email"],
            password=data["password"],
        )
        response = Response(
            {
                "access": access_token,
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        _set_refresh_cookie(response, refresh_token)
        return response


class RefreshTokenCookieView(APIView):
    """POST /api/v1/auth/refresh/ — Refresh access token using httpOnly cookie."""

    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        raw_refresh = request.COOKIES.get(REFRESH_COOKIE_NAME)
        if not raw_refresh:
            raise DomainError(
                "No refresh token cookie present.",
                code="missing_refresh_cookie",
                status_code=status.HTTP_401_UNAUTHORIZED,
            )

        try:
            refresh = RefreshToken(raw_refresh)
            user_id = refresh.payload.get("user_id")
            user = (
                User.objects.select_related("college")
                .filter(id=user_id, is_active=True, is_banned=False)
                .first()
            )
            if not user or not user.is_email_verified:
                raise DomainError(
                    "User session is no longer valid.",
                    code="invalid_user",
                    status_code=status.HTTP_401_UNAUTHORIZED,
                )

            access_token = str(refresh.access_token)
            new_refresh = RefreshToken.for_user(user)
        except TokenError as exc:
            raise DomainError(
                "Invalid or expired refresh token.",
                code="invalid_refresh_token",
                status_code=status.HTTP_401_UNAUTHORIZED,
            ) from exc

        response = Response(
            {
                "access": access_token,
                "user": UserProfileSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )
        _set_refresh_cookie(response, str(new_refresh))
        return response


class LogoutView(APIView):
    """POST /api/v1/auth/logout/ — Clear httpOnly refresh cookie."""

    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        response = Response(
            {"message": "Logged out successfully."},
            status=status.HTTP_200_OK,
        )
        _clear_refresh_cookie(response)
        return response


class PasswordResetRequestView(APIView):
    """POST /api/v1/auth/password-reset/ — Send password reset OTP."""

    permission_classes = [AllowAny]
    throttle_classes = [OTPRateThrottle]

    def post(self, request: Request) -> Response:
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        request_password_reset(email=serializer.validated_data["email"])
        return Response(
            {"message": "Password reset OTP sent to your college email."},
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    """POST /api/v1/auth/password-reset/confirm/ — Reset password via OTP."""

    permission_classes = [AllowAny]
    throttle_classes = [OTPRateThrottle]

    def post(self, request: Request) -> Response:
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        confirm_password_reset(
            email=data["email"],
            code=data["code"],
            new_password=data["new_password"],
        )
        return Response(
            {"message": "Password has been reset. You can now log in."},
            status=status.HTTP_200_OK,
        )


class MeView(APIView):
    """GET / PATCH /api/v1/me/ — Retrieve or update own student profile."""

    permission_classes = [IsVerifiedStudent]

    def get(self, request: Request) -> Response:
        user = (
            User.objects.select_related("college")
            .filter(id=request.user.id)
            .first()
        )
        return Response(
            UserProfileSerializer(user).data,
            status=status.HTTP_200_OK,
        )

    def patch(self, request: Request) -> Response:
        serializer = UserProfileSerializer(
            request.user,
            data=request.data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request: Request) -> Response:
        password = str(request.data.get("password") or "")
        mode = delete_student_account(user=request.user, password=password)
        response = Response(
            {
                "message": "Your account has been permanently deleted.",
                "mode": mode,
            },
            status=status.HTTP_200_OK,
        )
        _clear_refresh_cookie(response)
        return response


class PublicUserProfileView(APIView):
    """GET /api/v1/users/<id>/ — Only allows viewing own profile (admins can view any)."""

    permission_classes = [IsVerifiedStudent]

    def get(self, request: Request, user_id: int) -> Response:
        if request.user.role != User.Role.ADMIN and user_id != request.user.id:
            return Response(
                {"detail": "Not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        target_user = get_object_or_404(
            User.objects.select_related("college"),
            id=user_id,
            is_active=True,
            is_banned=False,
        )
        return Response(
            UserProfileSerializer(target_user).data,
            status=status.HTTP_200_OK,
        )
