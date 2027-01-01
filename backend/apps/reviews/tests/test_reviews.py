"""Reviews tests."""

import pytest
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.colleges.models import College
from apps.listings.models import Category, Listing
from apps.orders.services import create_order, process_demo_payment, verify_handover_code


@pytest.fixture(autouse=True)
def clear_throttle_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def college(db):
    return College.objects.create(
        name="IMS Engineering College",
        slug="imsec",
        email_domain="imsec.ac.in",
        city="Ghaziabad",
        state="Uttar Pradesh",
        is_active=True,
    )


@pytest.fixture
def users(college):
    seller = User.objects.create_user(
        email="seller2@imsec.ac.in",
        password="Password123",
        full_name="Review Seller",
        college=college,
        is_email_verified=True,
    )
    buyer = User.objects.create_user(
        email="buyer2@imsec.ac.in",
        password="Password123",
        full_name="Review Buyer",
        college=college,
        is_email_verified=True,
    )
    return {"seller": seller, "buyer": buyer}


@pytest.fixture
def completed_order(users, college):
    category = Category.objects.create(
        name="Books & Notes",
        slug="books-notes",
        icon="book-open",
        depreciation_rate="0.15",
    )
    listing = Listing.objects.create(
        seller=users["seller"],
        college=college,
        category=category,
        title="Engineering Mathematics Vol 1",
        description="Textbook with no marks.",
        price=35000,
        condition="like_new",
        status=Listing.Status.ACTIVE,
    )
    order = create_order(buyer=users["buyer"], listing_id=listing.id)
    process_demo_payment(user=users["buyer"], order=order)
    verify_handover_code(
        seller=users["seller"], order=order, code=order.buyer_handover_code
    )
    order.refresh_from_db()
    return order


@pytest.mark.django_db
class TestReviews:
    def test_buyer_reviews_seller_and_updates_trust_score(
        self, users, completed_order
    ):
        client = APIClient()
        client.force_authenticate(user=users["buyer"])

        res = client.post(
            reverse("order-review", kwargs={"order_id": completed_order.id}),
            {"rating": 5, "comment": "Great senior, item was in perfect shape!"},
        )
        assert res.status_code == status.HTTP_201_CREATED
        assert res.data["rating"] == 5

        users["seller"].refresh_from_db()
        assert float(users["seller"].trust_score) == 5.0
