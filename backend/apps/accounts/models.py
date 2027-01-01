"""Custom User and EmailOTP models for CampKart."""

import re
import secrets
from decimal import Decimal
from typing import Any

from django.contrib.auth.hashers import check_password as django_check_password
from django.contrib.auth.models import (
    AbstractBaseUser,
    BaseUserManager,
    PermissionsMixin,
)
from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models

from apps.colleges.models import College
from apps.core.models import TimeStampedModel


class UserManager(BaseUserManager["User"]):
    """Custom manager for email-based User authentication."""

    def normalize_email(self, email: str | None) -> str:
        """Lowercase the entire email address."""
        return (email or "").strip().lower()

    def create_user(
        self,
        email: str,
        password: str | None = None,
        **extra_fields: Any,
    ) -> "User":
        """Create and save a regular User with the given email and password."""
        normalized_email = self.normalize_email(email)
        if not normalized_email:
            raise ValueError("An email address is required.")

        user = self.model(email=normalized_email, **extra_fields)
        if password:
            user.set_password(password)
        else:
            user.set_unusable_password()
        user.save(using=self._db)
        return user

    def create_superuser(
        self,
        email: str,
        password: str | None = None,
        **extra_fields: Any,
    ) -> "User":
        """Create and save a SuperUser with the given email and password."""
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("is_active", True)
        extra_fields.setdefault("is_email_verified", True)
        extra_fields.setdefault("role", User.Role.ADMIN)
        extra_fields.setdefault("full_name", "CampKart Admin")

        if extra_fields.get("is_staff") is not True:
            raise ValueError("Superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("Superuser must have is_superuser=True.")

        return self.create_user(email=email, password=password, **extra_fields)


def generate_user_unique_id() -> str:
    """Generate a unique admin-only account ID (e.g. SS-A1B2C3D4)."""
    return f"SS-{secrets.token_hex(4).upper()}"


def normalize_mobile_number(raw: str) -> str:
    """Normalize an Indian mobile number to 10 digits."""
    digits = re.sub(r"\D", "", raw or "")
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    return digits


class User(AbstractBaseUser, PermissionsMixin, TimeStampedModel):
    """Custom User model using verified college email as USERNAME_FIELD.

    Hard Rule #2: Never expose email or phone number in UI or API responses.
    """

    class Role(models.TextChoices):
        STUDENT = "student", "Student"
        MODERATOR = "moderator", "Moderator"
        ADMIN = "admin", "Admin"

    unique_id = models.CharField(
        max_length=16,
        unique=True,
        db_index=True,
        null=True,
        blank=True,
        editable=False,
        help_text="Admin-only unique identifier assigned at account creation.",
    )
    email = models.EmailField(unique=True, db_index=True)
    mobile_number = models.CharField(
        max_length=15,
        unique=True,
        null=True,
        blank=True,
        db_index=True,
        help_text="Normalized 10-digit mobile number (admin-only, never exposed publicly).",
    )
    full_name = models.CharField(max_length=150)
    college = models.ForeignKey(
        College,
        on_delete=models.PROTECT,
        related_name="students",
        null=True,
        blank=True,
    )
    hostel_or_dept = models.CharField(
        max_length=120,
        blank=True,
        help_text="Optional profile info (never used as a meetup point).",
    )
    study_year = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
        validators=[MinValueValidator(1), MaxValueValidator(6)],
    )
    avatar = models.ImageField(upload_to="avatars/", null=True, blank=True)
    is_email_verified = models.BooleanField(default=False, db_index=True)
    role = models.CharField(
        max_length=20,
        choices=Role.choices,
        default=Role.STUDENT,
        db_index=True,
    )
    trust_score = models.DecimalField(
        max_digits=3,
        decimal_places=2,
        default=Decimal("5.00"),
    )
    is_banned = models.BooleanField(default=False, db_index=True)
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["full_name"]

    class Meta:
        ordering = ["-created_at"]

    def _ensure_unique_id(self) -> str:
        """Ensure this user has a collision-free unique_id before hashing or saving."""
        if not self.unique_id:
            candidate = generate_user_unique_id()
            while User.objects.filter(unique_id=candidate).exists():
                candidate = generate_user_unique_id()
            self.unique_id = candidate
        return self.unique_id

    def _salt_password_with_unique_id(self, raw_password: str) -> str:
        """Bind the raw password to this user's unique_id prior to PBKDF2 salting/hashing."""
        uid = self._ensure_unique_id()
        return f"{uid}:{raw_password}"

    def set_password(self, raw_password: str | None) -> None:
        if raw_password is None:
            super().set_password(None)
            return
        super().set_password(self._salt_password_with_unique_id(raw_password))
        # Keep the un-salted raw password out of memory beyond validation needs
        self._password = raw_password

    def check_password(self, raw_password: str) -> bool:
        if raw_password is None:
            return False

        def setter(upgraded_salted_password: str) -> None:
            # upgraded_salted_password is already salted with unique_id; avoid double-salting
            super(User, self).set_password(upgraded_salted_password)
            self._password = None
            self.save(update_fields=["password"])

        return django_check_password(
            self._salt_password_with_unique_id(raw_password),
            self.password,
            setter,
        )

    def save(self, *args: Any, **kwargs: Any) -> None:
        if self.email:
            self.email = self.email.strip().lower()
        if self.mobile_number:
            self.mobile_number = normalize_mobile_number(self.mobile_number) or None
        self._ensure_unique_id()
        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"{self.full_name} ({self.id})"


class EmailOTP(TimeStampedModel):
    """Hashed 6-digit email OTP with 10-minute expiry and 5-attempt limit."""

    class Purpose(models.TextChoices):
        SIGNUP = "signup", "Signup"
        LOGIN = "login", "Login"
        PASSWORD_RESET = "password_reset", "Password Reset"

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="email_otps",
    )
    code_hash = models.CharField(max_length=255)
    purpose = models.CharField(
        max_length=20,
        choices=Purpose.choices,
        default=Purpose.SIGNUP,
    )
    expires_at = models.DateTimeField(db_index=True)
    attempts = models.PositiveSmallIntegerField(default=0)
    consumed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"OTP({self.purpose}) for User#{self.user_id}"
