"""Tests for College, custom User model, and OpenAPI schema endpoint."""

import pytest
from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework.test import APIClient

from apps.colleges.models import College

User = get_user_model()


@pytest.mark.django_db
def test_college_normalizes_email_domain() -> None:
    college = College.objects.create(
        name="XYZ Institute of Technology",
        slug="xyz-it",
        email_domain="  @XYZ.EDU.IN ",
        city="Pune",
        state="Maharashtra",
    )
    assert college.email_domain == "xyz.edu.in"
    assert str(college) == "XYZ Institute of Technology (xyz.edu.in)"


@pytest.mark.django_db
def test_custom_user_creation_and_defaults() -> None:
    college = College.objects.create(
        name="NIT Example",
        slug="nit-example",
        email_domain="nit.ac.in",
        city="Nagpur",
        state="Maharashtra",
    )
    user = User.objects.create_user(
        email="  Student01@NIT.AC.IN ",
        password="StrongPassword123!",
        full_name="Aarav Sharma",
        college=college,
    )
    assert user.email == "student01@nit.ac.in"
    assert user.check_password("StrongPassword123!")
    assert user.is_email_verified is False
    assert user.role == User.Role.STUDENT
    assert user.is_banned is False
    assert user.is_active is True
    assert user.is_staff is False
    assert "student01@nit.ac.in" not in str(user)


@pytest.mark.django_db
def test_create_superuser() -> None:
    admin = User.objects.create_superuser(
        email="Admin@CampKart.in",
        password="AdminPassword123!",
    )
    assert admin.email == "admin@campkart.in"
    assert admin.is_staff is True
    assert admin.is_superuser is True
    assert admin.is_email_verified is True
    assert admin.role == User.Role.ADMIN


@pytest.mark.django_db
def test_password_is_salted_with_unique_id_and_hash_not_portable() -> None:
    from django.contrib.auth.hashers import check_password as django_check_password

    college = College.objects.create(
        name="Test College",
        slug="test-college-salt",
        email_domain="testsalt.ac.in",
        city="Ghaziabad",
        state="UP",
    )
    raw_password = "StrongPassword123!"
    user1 = User.objects.create_user(
        email="one@testsalt.ac.in",
        password=raw_password,
        full_name="User One",
        college=college,
    )
    user2 = User.objects.create_user(
        email="two@testsalt.ac.in",
        password=raw_password,
        full_name="User Two",
        college=college,
    )

    assert user1.unique_id and user1.unique_id.startswith("SS-")
    assert user2.unique_id and user2.unique_id.startswith("SS-")
    assert user1.unique_id != user2.unique_id
    # Both verify properly through the User model
    assert user1.check_password(raw_password) is True
    assert user2.check_password(raw_password) is True
    # Hash is bound to unique_id: plain password alone does NOT match stored PBKDF2 hash
    assert django_check_password(raw_password, user1.password) is False
    # Exact salted input matches stored PBKDF2 hash
    assert django_check_password(f"{user1.unique_id}:{raw_password}", user1.password) is True
    # Copying user1's hash to user2 fails verification because unique_id differs
    user2.password = user1.password
    assert user2.check_password(raw_password) is False


@pytest.mark.django_db
def test_openapi_docs_and_schema_endpoints() -> None:
    client = APIClient()
    schema_res = client.get(reverse("schema"))
    docs_res = client.get(reverse("swagger-ui"))
    assert schema_res.status_code == 200
    assert docs_res.status_code == 200
