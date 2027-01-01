import pytest
from django.core.cache import cache
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.colleges.models import College
from apps.listings.models import Category, Listing
from apps.orders.models import Order


@pytest.fixture(autouse=True)
def clear_throttle_cache():
    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def colleges(db):
    imsec = College.objects.create(
        name="IMS Engineering College",
        slug="imsec",
        email_domain="imsec.ac.in",
        city="Ghaziabad",
        state="Uttar Pradesh",
        is_active=True,
    )
    iitb = College.objects.create(
        name="IIT Bombay",
        slug="iitb",
        email_domain="iitb.ac.in",
        city="Mumbai",
        state="Maharashtra",
        is_active=True,
    )
    return {"imsec": imsec, "iitb": iitb}


@pytest.fixture
def category(db):
    return Category.objects.create(
        name="Cooling & Appliances",
        slug="cooling-appliances",
        icon="fan",
        depreciation_rate="0.25",
    )


@pytest.fixture
def users(colleges):
    seller = User.objects.create_user(
        email="seller@imsec.ac.in",
        password="Password123",
        full_name="Aman Seller",
        college=colleges["imsec"],
        is_email_verified=True,
    )
    buyer = User.objects.create_user(
        email="buyer@imsec.ac.in",
        password="Password123",
        full_name="Pooja Buyer",
        college=colleges["imsec"],
        is_email_verified=True,
    )
    other_college_buyer = User.objects.create_user(
        email="outsider@iitb.ac.in",
        password="Password123",
        full_name="Outsider IITB",
        college=colleges["iitb"],
        is_email_verified=True,
    )
    return {"seller": seller, "buyer": buyer, "outsider": other_college_buyer}


@pytest.fixture
def listing(users, colleges, category):
    return Listing.objects.create(
        seller=users["seller"],
        college=colleges["imsec"],
        category=category,
        title="Symphony 35L Room Air Cooler",
        description="Clean cooler with powerful airflow and working pump.",
        price=280000,  # ₹2,800 in paise
        original_price=650000,
        condition="like_new",
        age_months=5,
        status=Listing.Status.ACTIVE,
    )


@pytest.mark.django_db
class TestOrderLifecycleAndDemoEscrow:
    def test_full_escrow_lifecycle_demo_payment_and_handover_code(self, users, listing):
        client = APIClient()
        client.force_authenticate(user=users["buyer"])

        # 1. Buyer creates order
        res = client.post(reverse("order-list-create"), {"listing_id": listing.id})
        assert res.status_code == status.HTTP_201_CREATED
        order_id = res.data["id"]
        assert res.data["status"] == Order.Status.CREATED
        assert res.data["amount"] == 280000
        # 5% commission on 280000 = 14000 paise (₹140)
        assert res.data["commission_amount"] == 14000
        assert res.data["seller_payout"] == 266000
        # Buyer receives the plain 6-digit handover code
        handover_code = res.data["handover_code"]
        assert handover_code is not None
        assert len(handover_code) == 6

        listing.refresh_from_db()
        assert listing.status == Listing.Status.RESERVED

        # 2. Verify seller CANNOT see the handover code in detail endpoint
        seller_client = APIClient()
        seller_client.force_authenticate(user=users["seller"])
        seller_detail = seller_client.get(reverse("order-detail", kwargs={"order_id": order_id}))
        assert seller_detail.status_code == status.HTTP_200_OK
        assert seller_detail.data["handover_code"] is None

        # 3. Buyer processes Demo Payment
        pay_res = client.post(
            reverse("order-demo-pay", kwargs={"order_id": order_id}),
            {"payment_id": "demo_test_pay_999"},
        )
        assert pay_res.status_code == status.HTTP_200_OK
        assert pay_res.data["status"] == Order.Status.PAID
        assert pay_res.data["paid_at"] is not None

        # 4. Seller tries wrong handover code -> attempts increment
        wrong_res = seller_client.post(
            reverse("order-handover", kwargs={"order_id": order_id}),
            {"code": "000000"},
        )
        assert wrong_res.status_code == status.HTTP_400_BAD_REQUEST
        order = Order.objects.get(id=order_id)
        assert order.handover_code_attempts == 1

        # 5. Seller enters correct handover code -> completed & sold
        correct_res = seller_client.post(
            reverse("order-handover", kwargs={"order_id": order_id}),
            {"code": handover_code},
        )
        assert correct_res.status_code == status.HTTP_200_OK
        assert correct_res.data["status"] == Order.Status.COMPLETED

        listing.refresh_from_db()
        assert listing.status == Listing.Status.SOLD
        assert listing.sold_at is not None

    def test_cross_college_and_self_purchase_prohibited(self, users, listing):
        client = APIClient()

        # Self purchase blocked
        client.force_authenticate(user=users["seller"])
        self_res = client.post(reverse("order-list-create"), {"listing_id": listing.id})
        assert self_res.status_code == status.HTTP_400_BAD_REQUEST

        # Cross college purchase blocked
        client.force_authenticate(user=users["outsider"])
        cross_res = client.post(reverse("order-list-create"), {"listing_id": listing.id})
        assert cross_res.status_code == status.HTTP_400_BAD_REQUEST
