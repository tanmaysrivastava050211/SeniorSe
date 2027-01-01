"""AI price engine and campus chatbot tests."""

import pytest
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.ai.price_engine import calculate_ai_price_suggestion
from apps.colleges.models import College
from apps.listings.models import Category


@pytest.fixture(autouse=True)
def clear_throttle_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def category(db):
    return Category.objects.create(
        name="Cooling & Appliances",
        slug="cooling-appliances",
        icon="fan",
        depreciation_rate="0.25",
    )


@pytest.fixture
def user(db):
    college = College.objects.create(
        name="IMS Engineering College",
        slug="imsec",
        email_domain="imsec.ac.in",
        city="Ghaziabad",
        state="Uttar Pradesh",
        is_active=True,
    )
    return User.objects.create_user(
        email="student@imsec.ac.in",
        password="Password123",
        full_name="AI Student",
        college=college,
        is_email_verified=True,
    )


@pytest.mark.django_db
class TestAIFeatures:
    def test_price_engine_calculation_and_floor(self, category, user):
        client = APIClient()
        client.force_authenticate(user=user)

        res = client.post(
            reverse("ai-price-suggest"),
            {
                "category_id": category.id,
                "original_price": 100000,  # ₹1,000
                "condition": "good",
                "age_months": 12,
            },
        )
        assert res.status_code == status.HTTP_200_OK
        data = res.data
        # 1 year old, 25% dep = 0.75, good condition = 0.85 -> 100000 * 0.75 * 0.85 = 63750
        assert data["suggested"] == 63750
        assert data["low"] == int(63750 * 0.90)
        assert data["high"] == int(63750 * 1.10)
        assert "depreciation" in data["explanation"].lower()

    def test_price_engine_10_percent_floor_rule(self, category, user):
        # 10 years old with 25% depreciation would drop below 10%, but floor must trigger
        res = calculate_ai_price_suggestion(
            category_id=category.id,
            original_price=100000,
            condition="needs_repair",
            age_months=120,
        )
        assert res["suggested"] == 10000  # Exactly 10% floor

    def test_campus_assistant_chatbot(self):
        client = APIClient()
        res = client.post(
            reverse("ai-chat"),
            {"message": "How does the handover code and escrow work?"},
        )
        assert res.status_code == status.HTTP_200_OK
        assert "handover code" in res.data["reply"].lower()
        assert "escrow" in res.data["reply"].lower()
