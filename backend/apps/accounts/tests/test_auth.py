"""Comprehensive tests for Phase 1 Auth, Colleges, OTP rules, and JWT cookies."""

import re
from datetime import timedelta

import pytest
from django.core import mail
from django.core.cache import cache
from django.core.management import call_command
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.accounts.models import EmailOTP, User
from apps.colleges.models import College


@pytest.fixture(autouse=True)
def clear_throttle_cache() -> None:
    cache.clear()


@pytest.fixture
def colleges_loaded(db: None) -> None:
    call_command("loaddata", "fixtures/colleges.json")


def _extract_otp_from_outbox() -> str:
    assert len(mail.outbox) > 0
    body = mail.outbox[-1].body
    match = re.search(r"\b(\d{6})\b", body)
    assert match is not None, f"Could not find 6-digit OTP in email body: {body}"
    return match.group(1)


@pytest.mark.django_db
def test_colleges_fixture_includes_imsec_and_lists_active(
    colleges_loaded: None,
) -> None:
    client = APIClient()
    response = client.get(reverse("college-list"))
    assert response.status_code == 200
    domains = [c["email_domain"] for c in response.json()]
    assert "imsec.ac.in" in domains
    assert len(domains) == 3


def _imsec_id() -> int:
    return College.objects.get(email_domain="imsec.ac.in").id


@pytest.mark.django_db
def test_register_rejects_non_college_and_inactive_domains(
    colleges_loaded: None,
) -> None:
    College.objects.create(
        name="Inactive College",
        slug="inactive-college",
        email_domain="inactive.ac.in",
        city="Delhi",
        state="Delhi",
        is_active=False,
    )
    imsec_id = _imsec_id()
    client = APIClient()

    res_gmail = client.post(
        reverse("auth-register"),
        {
            "full_name": "Rohan Verma",
            "email": "rohan@gmail.com",
            "mobile_number": "9876543210",
            "college_id": imsec_id,
            "password": "StrongPassword123!",
            "confirm_password": "StrongPassword123!",
        },
        format="json",
    )
    assert res_gmail.status_code == 400
    assert res_gmail.json()["detail"] == "This email isn't from a supported college."
    assert res_gmail.json()["code"] == "unsupported_college_domain"

    res_inactive = client.post(
        reverse("auth-register"),
        {
            "full_name": "Rohan Verma",
            "email": "rohan@inactive.ac.in",
            "mobile_number": "9876543211",
            "college_id": imsec_id,
            "password": "StrongPassword123!",
            "confirm_password": "StrongPassword123!",
        },
        format="json",
    )
    assert res_inactive.status_code == 400
    assert (
        res_inactive.json()["detail"]
        == "This email isn't from a supported college."
    )


@pytest.mark.django_db
def test_register_validates_mobile_college_match_and_confirm_password(
    colleges_loaded: None,
) -> None:
    imsec = College.objects.get(email_domain="imsec.ac.in")
    iitb = College.objects.get(email_domain="iitb.ac.in")
    client = APIClient()

    # Password mismatch
    res_mismatch = client.post(
        reverse("auth-register"),
        {
            "full_name": "Aarav Test",
            "email": "aarav@imsec.ac.in",
            "mobile_number": "9876543210",
            "college_id": imsec.id,
            "password": "CampusPassword123!",
            "confirm_password": "DifferentPassword456!",
        },
        format="json",
    )
    assert res_mismatch.status_code == 400
    assert "confirm_password" in res_mismatch.json()["errors"]

    # Invalid mobile number
    res_bad_mobile = client.post(
        reverse("auth-register"),
        {
            "full_name": "Aarav Test",
            "email": "aarav@imsec.ac.in",
            "mobile_number": "12345",
            "college_id": imsec.id,
            "password": "CampusPassword123!",
            "confirm_password": "CampusPassword123!",
        },
        format="json",
    )
    assert res_bad_mobile.status_code == 400
    assert "mobile_number" in res_bad_mobile.json()["errors"]

    # Selected college does not match email domain
    res_college_mismatch = client.post(
        reverse("auth-register"),
        {
            "full_name": "Aarav Test",
            "email": "aarav@imsec.ac.in",
            "mobile_number": "9876543210",
            "college_id": iitb.id,
            "password": "CampusPassword123!",
            "confirm_password": "CampusPassword123!",
        },
        format="json",
    )
    assert res_college_mismatch.status_code == 400
    assert res_college_mismatch.json()["code"] == "college_email_mismatch"


@pytest.mark.django_db
def test_register_imsec_assigns_admin_only_unique_id_and_mobile(
    colleges_loaded: None,
) -> None:
    imsec_id = _imsec_id()
    client = APIClient()
    res = client.post(
        reverse("auth-register"),
        {
            "full_name": "Tanmay Student",
            "email": "tanmay@imsec.ac.in",
            "mobile_number": "+91 9876543210",
            "college_id": imsec_id,
            "password": "CampusPassword123!",
            "confirm_password": "CampusPassword123!",
            "hostel_or_dept": "CSE Dept",
            "study_year": 3,
        },
        format="json",
    )
    assert res.status_code == 201
    data = res.json()
    assert "email" not in data["user"]
    assert "mobile_number" not in data["user"]
    assert "unique_id" not in data["user"]
    assert data["user"]["college"]["email_domain"] == "imsec.ac.in"
    assert data["user"]["is_email_verified"] is False

    student = User.objects.get(email="tanmay@imsec.ac.in")
    assert student.mobile_number == "9876543210"
    assert student.unique_id is not None and student.unique_id.startswith("SS-")

    # Admin API DOES expose unique_id and mobile_number
    admin = User.objects.create_superuser(
        email="admin@imsec.ac.in",
        password="AdminPassword123!",
        full_name="Admin User",
        college_id=imsec_id,
    )
    admin_client = APIClient()
    admin_client.force_authenticate(user=admin)
    admin_res = admin_client.get(
        reverse("admin-user-list"), {"search": student.unique_id}
    )
    assert admin_res.status_code == 200
    assert len(admin_res.json()) == 1
    assert admin_res.json()[0]["unique_id"] == student.unique_id
    assert admin_res.json()[0]["mobile_number"] == "9876543210"

    # Duplicate mobile number is rejected
    dup_res = client.post(
        reverse("auth-register"),
        {
            "full_name": "Other Student",
            "email": "otherstudent@imsec.ac.in",
            "mobile_number": "9876543210",
            "college_id": imsec_id,
            "password": "CampusPassword123!",
            "confirm_password": "CampusPassword123!",
        },
        format="json",
    )
    assert dup_res.status_code == 400
    assert dup_res.json()["code"] == "mobile_already_registered"

    otp_code = _extract_otp_from_outbox()
    otp_record = EmailOTP.objects.get(user__email="tanmay@imsec.ac.in")
    assert otp_record.code_hash != otp_code
    assert otp_record.attempts == 0


@pytest.mark.django_db
def test_otp_send_rate_limit_max_1_per_30_minutes(
    colleges_loaded: None,
) -> None:
    client = APIClient()
    client.post(
        reverse("auth-register"),
        {
            "full_name": "Ananya Gupta",
            "email": "ananya@imsec.ac.in",
            "mobile_number": "9876543212",
            "college_id": _imsec_id(),
            "password": "CampusPassword123!",
            "confirm_password": "CampusPassword123!",
        },
        format="json",
    )

    # Immediate resend within 30 minutes must be blocked with 429
    resend_blocked = client.post(
        reverse("auth-resend-otp"),
        {"email": "ananya@imsec.ac.in"},
        format="json",
    )
    assert resend_blocked.status_code == 429
    assert resend_blocked.json()["code"] == "otp_rate_limited"

    # Move created_at back 31 minutes so the 30-minute window passes
    EmailOTP.objects.filter(user__email="ananya@imsec.ac.in").update(
        created_at=timezone.now() - timedelta(minutes=31)
    )
    resend_ok = client.post(
        reverse("auth-resend-otp"),
        {"email": "ananya@imsec.ac.in"},
        format="json",
    )
    assert resend_ok.status_code == 200


@pytest.mark.django_db
def test_otp_expiry_rejected(colleges_loaded: None) -> None:
    client = APIClient()
    client.post(
        reverse("auth-register"),
        {
            "full_name": "Karan Singh",
            "email": "karan@imsec.ac.in",
            "mobile_number": "9876543213",
            "college_id": _imsec_id(),
            "password": "CampusPassword123!",
            "confirm_password": "CampusPassword123!",
        },
        format="json",
    )
    otp_code = _extract_otp_from_outbox()

    # Expire the OTP
    EmailOTP.objects.filter(user__email="karan@imsec.ac.in").update(
        expires_at=timezone.now() - timedelta(seconds=5)
    )

    res = client.post(
        reverse("auth-verify-otp"),
        {"email": "karan@imsec.ac.in", "code": otp_code},
        format="json",
    )
    assert res.status_code == 400
    assert res.json()["code"] == "otp_expired"


@pytest.mark.django_db
def test_otp_attempt_lockout_after_3_wrong_attempts(
    colleges_loaded: None,
) -> None:
    client = APIClient()
    client.post(
        reverse("auth-register"),
        {
            "full_name": "Priya Patel",
            "email": "priya@imsec.ac.in",
            "mobile_number": "9876543214",
            "college_id": _imsec_id(),
            "password": "CampusPassword123!",
            "confirm_password": "CampusPassword123!",
        },
        format="json",
    )
    real_code = _extract_otp_from_outbox()
    wrong_code = "000000" if real_code != "000000" else "999999"

    # Attempt 1 (wrong)
    res1 = client.post(
        reverse("auth-verify-otp"),
        {"email": "priya@imsec.ac.in", "code": wrong_code},
        format="json",
    )
    assert res1.status_code == 400
    assert res1.json()["code"] == "invalid_otp"

    # Attempt 2 (wrong)
    res2 = client.post(
        reverse("auth-verify-otp"),
        {"email": "priya@imsec.ac.in", "code": wrong_code},
        format="json",
    )
    assert res2.status_code == 400
    assert res2.json()["code"] == "invalid_otp"

    # Attempt 3 (wrong -> triggers lockout and tells user to contact admin)
    res3 = client.post(
        reverse("auth-verify-otp"),
        {"email": "priya@imsec.ac.in", "code": wrong_code},
        format="json",
    )
    assert res3.status_code == 400
    assert res3.json()["code"] == "otp_locked_out"
    assert "contact the admin" in res3.json()["detail"].lower()

    # Attempt 4 with the ACTUAL right code must still fail because OTP is invalidated
    res4 = client.post(
        reverse("auth-verify-otp"),
        {"email": "priya@imsec.ac.in", "code": real_code},
        format="json",
    )
    assert res4.status_code == 400
    assert res4.json()["code"] == "otp_locked_out"


@pytest.mark.django_db
def test_unverified_login_is_blocked(colleges_loaded: None) -> None:
    client = APIClient()
    client.post(
        reverse("auth-register"),
        {
            "full_name": "Vikram Rao",
            "email": "vikram@imsec.ac.in",
            "mobile_number": "9876543215",
            "college_id": _imsec_id(),
            "password": "CampusPassword123!",
            "confirm_password": "CampusPassword123!",
        },
        format="json",
    )

    login_res = client.post(
        reverse("auth-login"),
        {"email": "vikram@imsec.ac.in", "password": "CampusPassword123!"},
        format="json",
    )
    assert login_res.status_code == 403
    assert login_res.json()["code"] == "email_not_verified"


@pytest.mark.django_db
def test_full_verify_login_refresh_me_and_college_scoped_profile(
    colleges_loaded: None,
) -> None:
    client = APIClient()
    client.post(
        reverse("auth-register"),
        {
            "full_name": "Neha Sharma",
            "email": "neha@imsec.ac.in",
            "mobile_number": "9876543216",
            "college_id": _imsec_id(),
            "password": "CampusPassword123!",
            "confirm_password": "CampusPassword123!",
        },
        format="json",
    )
    otp_code = _extract_otp_from_outbox()

    verify_res = client.post(
        reverse("auth-verify-otp"),
        {"email": "neha@imsec.ac.in", "code": otp_code},
        format="json",
    )
    assert verify_res.status_code == 200
    assert "access" in verify_res.json()
    assert "campkart_refresh" in verify_res.cookies
    assert verify_res.cookies["campkart_refresh"]["httponly"] is True

    access_token = verify_res.json()["access"]
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")

    # GET /api/v1/me/
    me_res = client.get(reverse("me"))
    assert me_res.status_code == 200
    assert me_res.json()["full_name"] == "Neha Sharma"
    assert "email" not in me_res.json()
    assert "mobile_number" not in me_res.json()
    assert "unique_id" not in me_res.json()

    # PATCH /api/v1/me/
    patch_res = client.patch(
        reverse("me"),
        {"hostel_or_dept": "IT Department", "study_year": 4},
        format="json",
    )
    assert patch_res.status_code == 200
    assert patch_res.json()["hostel_or_dept"] == "IT Department"
    assert patch_res.json()["study_year"] == 4

    # Cookie Refresh
    refresh_res = client.post(reverse("auth-refresh"))
    assert refresh_res.status_code == 200
    assert "access" in refresh_res.json()

    # College isolation and own-profile-only access on GET /api/v1/users/<id>/
    imsec = College.objects.get(email_domain="imsec.ac.in")
    same_college_user = User.objects.create_user(
        email="peer@imsec.ac.in",
        password="CampusPassword123!",
        full_name="Peer Student",
        college=imsec,
        is_email_verified=True,
    )
    same_college_res = client.get(
        reverse("public-user-profile", kwargs={"user_id": same_college_user.id})
    )
    assert same_college_res.status_code == 404

    iitb = College.objects.get(email_domain="iitb.ac.in")
    other_college_user = User.objects.create_user(
        email="other@iitb.ac.in",
        password="CampusPassword123!",
        full_name="Other Campus Student",
        college=iitb,
        is_email_verified=True,
    )
    cross_college_res = client.get(
        reverse("public-user-profile", kwargs={"user_id": other_college_user.id})
    )
    assert cross_college_res.status_code == 404

    own_user = User.objects.get(email="neha@imsec.ac.in")
    own_res = client.get(
        reverse("public-user-profile", kwargs={"user_id": own_user.id})
    )
    assert own_res.status_code == 200
    assert own_res.json()["full_name"] == "Neha Sharma"

    # Logout clears cookie
    logout_res = client.post(reverse("auth-logout"))
    assert logout_res.status_code == 200
    assert logout_res.cookies["campkart_refresh"].value == ""


@pytest.mark.django_db
def test_password_reset_via_email_otp(colleges_loaded: None) -> None:
    imsec = College.objects.get(email_domain="imsec.ac.in")
    User.objects.create_user(
        email="resetuser@imsec.ac.in",
        password="OldPassword123!",
        full_name="Reset User",
        college=imsec,
        is_email_verified=True,
    )
    client = APIClient()

    req_res = client.post(
        reverse("auth-password-reset"),
        {"email": "resetuser@imsec.ac.in"},
        format="json",
    )
    assert req_res.status_code == 200
    reset_otp = _extract_otp_from_outbox()

    confirm_res = client.post(
        reverse("auth-password-reset-confirm"),
        {
            "email": "resetuser@imsec.ac.in",
            "code": reset_otp,
            "new_password": "NewStrongPassword456!",
        },
        format="json",
    )
    assert confirm_res.status_code == 200

    # Login with new password succeeds
    login_res = client.post(
        reverse("auth-login"),
        {
            "email": "resetuser@imsec.ac.in",
            "password": "NewStrongPassword456!",
        },
        format="json",
    )
    assert login_res.status_code == 200


@pytest.mark.django_db
def test_delete_own_account_requires_password_and_removes_user(
    colleges_loaded: None,
) -> None:
    imsec = College.objects.get(email_domain="imsec.ac.in")
    user = User.objects.create_user(
        email="deleteme@imsec.ac.in",
        password="DeletePass123!",
        full_name="Delete Me",
        mobile_number="9876543299",
        college=imsec,
        is_email_verified=True,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    bad_pw_res = client.delete(
        reverse("me"), {"password": "WrongPassword"}, format="json"
    )
    assert bad_pw_res.status_code == 400
    assert bad_pw_res.json()["code"] == "invalid_password"
    assert User.objects.filter(id=user.id).exists()

    ok_res = client.delete(
        reverse("me"), {"password": "DeletePass123!"}, format="json"
    )
    assert ok_res.status_code == 200
    assert ok_res.json()["mode"] == "deleted"
    assert not User.objects.filter(id=user.id).exists()

