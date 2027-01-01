"""Serializers for authentication and user profiles.

Hard Rule #2: Never expose any user's email or phone number in any API response.
"""

import re

from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from apps.colleges.serializers import CollegeSerializer

from .models import User, normalize_mobile_number


class RegisterSerializer(serializers.Serializer):
    """Input serializer for student registration."""

    full_name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    mobile_number = serializers.CharField(max_length=20)
    college_id = serializers.IntegerField(min_value=1)
    password = serializers.CharField(
        write_only=True, min_length=8, style={"input_type": "password"}
    )
    confirm_password = serializers.CharField(
        write_only=True, min_length=8, style={"input_type": "password"}
    )
    hostel_or_dept = serializers.CharField(
        max_length=120, required=False, allow_blank=True, default=""
    )
    study_year = serializers.IntegerField(
        min_value=1, max_value=6, required=False, allow_null=True, default=None
    )

    def validate_mobile_number(self, value: str) -> str:
        normalized = normalize_mobile_number(value)
        if not re.fullmatch(r"[6-9]\d{9}", normalized):
            raise serializers.ValidationError(
                "Enter a valid 10-digit Indian mobile number."
            )
        return normalized

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def validate(self, attrs: dict) -> dict:
        if attrs.get("password") != attrs.get("confirm_password"):
            raise serializers.ValidationError(
                {"confirm_password": "Passwords do not match."}
            )
        return attrs


class VerifyOTPSerializer(serializers.Serializer):
    """Input serializer for 6-digit OTP verification."""

    email = serializers.EmailField()
    code = serializers.RegexField(
        regex=r"^\d{6}$",
        error_messages={"invalid": "Enter a valid 6-digit numeric OTP code."},
    )


class ResendOTPSerializer(serializers.Serializer):
    """Input serializer for resending a signup verification OTP."""

    email = serializers.EmailField()


class LoginSerializer(serializers.Serializer):
    """Input serializer for student login."""

    email = serializers.EmailField()
    password = serializers.CharField(
        write_only=True, style={"input_type": "password"}
    )


class PasswordResetRequestSerializer(serializers.Serializer):
    """Input serializer for requesting a password reset OTP."""

    email = serializers.EmailField()


class PasswordResetConfirmSerializer(serializers.Serializer):
    """Input serializer for confirming password reset via OTP."""

    email = serializers.EmailField()
    code = serializers.RegexField(
        regex=r"^\d{6}$",
        error_messages={"invalid": "Enter a valid 6-digit numeric OTP code."},
    )
    new_password = serializers.CharField(
        write_only=True, min_length=8, style={"input_type": "password"}
    )

    def validate_new_password(self, value: str) -> str:
        validate_password(value)
        return value


class UserProfileSerializer(serializers.ModelSerializer):
    """Safe user representation (NEVER includes email or phone)."""

    college = CollegeSerializer(read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "full_name",
            "college",
            "hostel_or_dept",
            "study_year",
            "avatar",
            "is_email_verified",
            "role",
            "trust_score",
            "created_at",
        )
        read_only_fields = (
            "id",
            "college",
            "is_email_verified",
            "role",
            "trust_score",
            "created_at",
        )


class AdminUserListSerializer(serializers.ModelSerializer):
    """Admin-only user serializer including unique ID, mobile, email, and status flags."""

    college = CollegeSerializer(read_only=True)

    class Meta:
        model = User
        fields = (
            "id",
            "unique_id",
            "email",
            "mobile_number",
            "full_name",
            "college",
            "hostel_or_dept",
            "study_year",
            "avatar",
            "role",
            "is_active",
            "is_banned",
            "is_email_verified",
            "trust_score",
            "created_at",
        )
        read_only_fields = fields


class AdminCreateUserSerializer(serializers.Serializer):
    """Input serializer for administrators to manually add a student or staff account."""

    email = serializers.EmailField()
    mobile_number = serializers.CharField(
        max_length=20, required=False, allow_blank=True, allow_null=True
    )
    full_name = serializers.CharField(max_length=150)
    college_id = serializers.IntegerField(required=False, allow_null=True)
    password = serializers.CharField(min_length=8, write_only=True)
    role = serializers.ChoiceField(choices=User.Role.choices, default=User.Role.STUDENT)
    hostel_or_dept = serializers.CharField(
        max_length=120, required=False, allow_blank=True, default=""
    )
    study_year = serializers.IntegerField(
        required=False, allow_null=True, min_value=1, max_value=6
    )
    is_active = serializers.BooleanField(default=True)
    is_email_verified = serializers.BooleanField(default=True)


class AdminUserStatusUpdateSerializer(serializers.Serializer):
    """Input serializer for administrators to suspend, activate, or ban accounts."""

    is_active = serializers.BooleanField(required=False)
    is_banned = serializers.BooleanField(required=False)
    role = serializers.ChoiceField(choices=User.Role.choices, required=False)


class AdminOrderPartySerializer(serializers.ModelSerializer):
    """Admin-only user serializer for orders showing unique ID, email, mobile, and student details."""

    class Meta:
        model = User
        fields = (
            "id",
            "unique_id",
            "full_name",
            "email",
            "mobile_number",
            "hostel_or_dept",
            "study_year",
            "trust_score",
        )
        read_only_fields = fields


class AdminOrderListingSerializer(serializers.Serializer):
    """Summary of the listing attached to an order for admin inspection."""

    id = serializers.IntegerField(read_only=True)
    title = serializers.CharField(read_only=True)
    price = serializers.IntegerField(read_only=True)
    cover_image = serializers.SerializerMethodField()

    def get_cover_image(self, obj) -> str | None:
        cover = obj.images.filter(is_cover=True).first() or obj.images.first()
        if not cover or not cover.image:
            return None
        request = self.context.get("request")
        if request:
            return request.build_absolute_uri(cover.image.url)
        return cover.image.url


class AdminOrderListSerializer(serializers.Serializer):
    """Comprehensive Order serializer for the campus administrator console."""

    id = serializers.IntegerField(read_only=True)
    status = serializers.CharField(read_only=True)
    amount = serializers.IntegerField(read_only=True)
    commission_amount = serializers.IntegerField(read_only=True)
    seller_payout = serializers.IntegerField(read_only=True)
    buyer = AdminOrderPartySerializer(read_only=True)
    seller = AdminOrderPartySerializer(read_only=True)
    listing = AdminOrderListingSerializer(read_only=True)
    created_at = serializers.DateTimeField(read_only=True)
    paid_at = serializers.DateTimeField(read_only=True, allow_null=True)
    handed_over_at = serializers.DateTimeField(read_only=True, allow_null=True)
    completed_at = serializers.DateTimeField(read_only=True, allow_null=True)
    dispute_reason = serializers.CharField(read_only=True, allow_null=True)

