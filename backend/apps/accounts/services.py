"""Business logic services for authentication, college domain verification, and OTPs."""

import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.mail import send_mail
from django.db import transaction
from django.utils import timezone
from rest_framework import status
from rest_framework_simplejwt.tokens import RefreshToken

from apps.colleges.models import College
from apps.core.exceptions import DomainError

from .models import EmailOTP, User

OTP_EXPIRY_MINUTES = 10
OTP_SEND_COOLDOWN_MINUTES = 30
OTP_MAX_ATTEMPTS = 3


def normalize_email_address(email: str) -> str:
    """Strip and lowercase an email address."""
    return (email or "").strip().lower()


def resolve_active_college_for_email(email: str) -> College:
    """Validate that the email domain belongs to an active College."""
    normalized = normalize_email_address(email)
    if "@" not in normalized:
        raise DomainError(
            "Enter a valid college email address.",
            code="invalid_email",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    domain = normalized.rsplit("@", 1)[1].strip()
    college = College.objects.filter(
        email_domain=domain, is_active=True
    ).first()
    if not college:
        raise DomainError(
            "This email isn't from a supported college.",
            code="unsupported_college_domain",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    return college


def generate_and_send_otp(
    user: User, purpose: str = EmailOTP.Purpose.SIGNUP
) -> str:
    """Generate a 6-digit OTP, store its hash, and email it.

    Enforces send rate-limit: max 1 OTP per 30 minutes per email.
    """
    now = timezone.now()
    cooldown_cutoff = now - timedelta(minutes=OTP_SEND_COOLDOWN_MINUTES)

    recent_otp_exists = EmailOTP.objects.filter(
        user=user,
        created_at__gte=cooldown_cutoff,
    ).exists()

    if recent_otp_exists:
        raise DomainError(
            "An OTP was already sent recently. You can request at most 1 OTP every 30 minutes.",
            code="otp_rate_limited",
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
        )

    with transaction.atomic():
        # Invalidate any older unconsumed OTPs for the same purpose
        EmailOTP.objects.filter(
            user=user,
            purpose=purpose,
            consumed_at__isnull=True,
            expires_at__gt=now,
        ).update(expires_at=now)

        plain_code = f"{secrets.randbelow(1_000_000):06d}"
        EmailOTP.objects.create(
            user=user,
            code_hash=make_password(plain_code),
            purpose=purpose,
            expires_at=now + timedelta(minutes=OTP_EXPIRY_MINUTES),
            attempts=0,
        )

    send_mail(
        subject="Your SeniorSe Verification Code",
        message=(
            f"Hi {user.full_name},\n\n"
            f"Your 6-digit SeniorSe verification code is: {plain_code}\n\n"
            f"This code expires in {OTP_EXPIRY_MINUTES} minutes. "
            f"Do not share this code with anyone."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )
    return plain_code


def register_student(
    *,
    full_name: str,
    email: str,
    mobile_number: str,
    college_id: int,
    password: str,
    hostel_or_dept: str = "",
    study_year: int | None = None,
) -> User:
    """Register a student with an active college email, mobile, and college match."""
    normalized_email = normalize_email_address(email)
    college = College.objects.filter(id=college_id, is_active=True).first()
    if not college:
        raise DomainError(
            "Selected college is invalid or not yet active.",
            code="invalid_college",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    email_college = resolve_active_college_for_email(normalized_email)
    if email_college.id != college.id:
        raise DomainError(
            f"Your email domain must match {college.name} (@{college.email_domain}).",
            code="college_email_mismatch",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    existing_user = User.objects.filter(email=normalized_email).first()
    if existing_user and existing_user.is_email_verified:
        raise DomainError(
            "An account with this college email already exists. Please log in.",
            code="email_already_registered",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    mobile_conflict_qs = User.objects.filter(mobile_number=mobile_number)
    if existing_user:
        mobile_conflict_qs = mobile_conflict_qs.exclude(id=existing_user.id)
    if mobile_conflict_qs.exists():
        raise DomainError(
            "An account with this mobile number already exists.",
            code="mobile_already_registered",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if existing_user:
        existing_user.full_name = full_name.strip()
        existing_user.college = college
        existing_user.mobile_number = mobile_number
        existing_user.hostel_or_dept = hostel_or_dept.strip()
        existing_user.study_year = study_year
        existing_user.set_password(password)
        existing_user.save()
        user = existing_user
    else:
        user = User.objects.create_user(
            email=normalized_email,
            mobile_number=mobile_number,
            password=password,
            full_name=full_name.strip(),
            college=college,
            hostel_or_dept=hostel_or_dept.strip(),
            study_year=study_year,
            is_email_verified=False,
        )

    generate_and_send_otp(user, purpose=EmailOTP.Purpose.SIGNUP)
    return user


def issue_tokens_for_user(user: User) -> tuple[str, str]:
    """Generate (access_token, refresh_token) pair for a verified user."""
    refresh = RefreshToken.for_user(user)
    return str(refresh.access_token), str(refresh)


def verify_email_otp(
    *,
    email: str,
    code: str,
    purpose: str = EmailOTP.Purpose.SIGNUP,
) -> tuple[User, str, str]:
    """Verify a 6-digit OTP code.

    Checks expiry (expires_at) and attempt count (max 3 wrong attempts;
    increments attempts on failure and invalidates at 3, instructing user to contact admin).
    """
    normalized_email = normalize_email_address(email)
    user = (
        User.objects.select_related("college")
        .filter(email=normalized_email)
        .first()
    )
    if not user:
        raise DomainError(
            "No account found for this college email.",
            code="user_not_found",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    otp = (
        EmailOTP.objects.filter(
            user=user,
            purpose=purpose,
            consumed_at__isnull=True,
        )
        .order_by("-created_at")
        .first()
    )
    if not otp:
        raise DomainError(
            "No active OTP found. Please request a new OTP.",
            code="otp_not_found",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    now = timezone.now()

    if otp.attempts >= OTP_MAX_ATTEMPTS:
        raise DomainError(
            "Maximum of 3 wrong attempts exceeded. "
            "This OTP is invalidated; please contact the admin.",
            code="otp_locked_out",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if now >= otp.expires_at:
        raise DomainError(
            "This OTP has expired. Please request a new OTP.",
            code="otp_expired",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    if not check_password(code.strip(), otp.code_hash):
        otp.attempts += 1
        if otp.attempts >= OTP_MAX_ATTEMPTS:
            otp.expires_at = now
            otp.save(update_fields=["attempts", "expires_at", "updated_at"])
            raise DomainError(
                "Maximum of 3 wrong attempts reached. "
                "Your OTP has been invalidated; please contact the admin.",
                code="otp_locked_out",
                status_code=status.HTTP_400_BAD_REQUEST,
            )
        otp.save(update_fields=["attempts", "updated_at"])
        remaining = OTP_MAX_ATTEMPTS - otp.attempts
        raise DomainError(
            f"Incorrect OTP code. {remaining} attempt(s) remaining before lockout.",
            code="invalid_otp",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    with transaction.atomic():
        otp.consumed_at = now
        otp.save(update_fields=["consumed_at", "updated_at"])
        if not user.is_email_verified:
            user.is_email_verified = True
            user.save(update_fields=["is_email_verified", "updated_at"])

    access_token, refresh_token = issue_tokens_for_user(user)
    return user, access_token, refresh_token


def resend_verification_otp(*, email: str) -> None:
    """Resend a signup verification OTP (enforces 1 per 30 min rate limit)."""
    normalized_email = normalize_email_address(email)
    user = User.objects.filter(email=normalized_email).first()
    if not user:
        raise DomainError(
            "No account found for this college email.",
            code="user_not_found",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    if user.is_email_verified:
        raise DomainError(
            "This account is already verified. Please log in.",
            code="already_verified",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    generate_and_send_otp(user, purpose=EmailOTP.Purpose.SIGNUP)


def authenticate_student(
    *, email: str, password: str
) -> tuple[User, str, str]:
    """Authenticate student by email + password.

    Blocks unverified users (resending OTP if cooldown allows) and banned users.
    """
    normalized_email = normalize_email_address(email)
    user = (
        User.objects.select_related("college")
        .filter(email=normalized_email)
        .first()
    )
    if not user or not user.check_password(password):
        raise DomainError(
            "Invalid college email or password.",
            code="invalid_credentials",
            status_code=status.HTTP_401_UNAUTHORIZED,
        )

    if user.is_banned or not user.is_active:
        raise DomainError(
            "Your account has been suspended. Please contact the admin.",
            code="account_banned",
            status_code=status.HTTP_403_FORBIDDEN,
        )

    if not user.is_email_verified:
        try:
            generate_and_send_otp(user, purpose=EmailOTP.Purpose.SIGNUP)
        except DomainError:
            # Rate limit active; user can still use the previously sent OTP
            pass
        raise DomainError(
            "Your college email is not verified yet. Please enter your 6-digit OTP to continue.",
            code="email_not_verified",
            status_code=status.HTTP_403_FORBIDDEN,
        )

    access_token, refresh_token = issue_tokens_for_user(user)
    return user, access_token, refresh_token


def request_password_reset(*, email: str) -> None:
    """Send a password reset OTP to an existing verified college user."""
    normalized_email = normalize_email_address(email)
    user = User.objects.filter(email=normalized_email).first()
    if not user:
        raise DomainError(
            "No account found for this college email.",
            code="user_not_found",
            status_code=status.HTTP_400_BAD_REQUEST,
        )
    generate_and_send_otp(user, purpose=EmailOTP.Purpose.PASSWORD_RESET)


def confirm_password_reset(
    *, email: str, code: str, new_password: str
) -> None:
    """Verify password reset OTP and update the user's password."""
    user, _, _ = verify_email_otp(
        email=email,
        code=code,
        purpose=EmailOTP.Purpose.PASSWORD_RESET,
    )
    user.set_password(new_password)
    user.save(update_fields=["password", "updated_at"])


def delete_student_account(*, user: User, password: str) -> str:
    """Delete or anonymize a student's own account after verifying password.

    - Blocks deletion if active or disputed orders exist.
    - Hard-deletes when no protected orders/payouts reference the user.
    - Otherwise removes active listings, OTPs, wishlists, and personal details,
      freeing email and mobile number while preserving protected order history.
    """
    from django.db.models import Q

    from apps.listings.models import Listing, Wishlist
    from apps.orders.models import Order
    from apps.payments.models import Payout

    if not password or not user.check_password(password):
        raise DomainError(
            "Incorrect password. Please enter your current password to delete your account.",
            code="invalid_password",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    active_order_exists = Order.objects.filter(
        Q(buyer=user) | Q(seller=user),
        status__in=[Order.Status.CREATED, Order.Status.PAID, Order.Status.DISPUTED],
    ).exists()
    if active_order_exists:
        raise DomainError(
            "You have active or disputed orders. Please complete or resolve them before deleting your account.",
            code="active_orders_exist",
            status_code=status.HTTP_400_BAD_REQUEST,
        )

    has_protected_history = (
        Order.objects.filter(Q(buyer=user) | Q(seller=user)).exists()
        or Payout.objects.filter(seller=user).exists()
    )

    with transaction.atomic():
        if not has_protected_history:
            user.delete()
            return "deleted"

        # Free email/mobile and scrub personal profile data while keeping order integrity
        Wishlist.objects.filter(user=user).delete()
        EmailOTP.objects.filter(user=user).delete()
        Listing.objects.filter(seller=user).exclude(orders__isnull=False).delete()
        Listing.objects.filter(seller=user, orders__isnull=False).update(
            status=Listing.Status.REMOVED
        )

        if user.avatar:
            user.avatar.delete(save=False)

        user.full_name = "Deleted Student"
        user.email = f"deleted-{user.id}-{secrets.token_hex(4)}@deleted.seniorse.invalid"
        user.mobile_number = None
        user.hostel_or_dept = ""
        user.study_year = None
        user.is_email_verified = False
        user.is_active = False
        user.set_unusable_password()
        user.save()
        return "anonymized"
