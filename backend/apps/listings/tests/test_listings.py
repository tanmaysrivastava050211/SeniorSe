import io

import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.urls import reverse
from PIL import Image
from rest_framework import status
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.colleges.models import College
from apps.listings.models import Category, Listing, Wishlist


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
        slug="iit-bombay",
        email_domain="iitb.ac.in",
        city="Mumbai",
        state="Maharashtra",
        is_active=True,
    )
    return {"imsec": imsec, "iitb": iitb}


@pytest.fixture
def categories(db):
    electronics = Category.objects.create(
        name="Electronics & Gadgets",
        slug="electronics",
        icon="laptop",
        depreciation_rate="0.22",
    )
    books = Category.objects.create(
        name="Textbooks & Notes",
        slug="books",
        icon="book",
        depreciation_rate="0.18",
    )
    return {"electronics": electronics, "books": books}


@pytest.fixture
def users(colleges):
    seller_a = User.objects.create_user(
        email="seller_a@imsec.ac.in",
        password="StrongPassword123",
        full_name="Aarav Seller",
        college=colleges["imsec"],
        study_year=3,
        is_email_verified=True,
    )
    buyer_a = User.objects.create_user(
        email="buyer_a@imsec.ac.in",
        password="StrongPassword123",
        full_name="Priya Buyer",
        college=colleges["imsec"],
        study_year=2,
        is_email_verified=True,
    )
    student_b = User.objects.create_user(
        email="student_b@iitb.ac.in",
        password="StrongPassword123",
        full_name="Rohan IITB",
        college=colleges["iitb"],
        study_year=3,
        is_email_verified=True,
    )
    return {"seller_a": seller_a, "buyer_a": buyer_a, "student_b": student_b}


def make_test_image(name="item.jpg", fmt="JPEG", size=(200, 200)) -> SimpleUploadedFile:
    buf = io.BytesIO()
    img = Image.new("RGB", size, color=(8, 103, 136))
    img.save(buf, format=fmt)
    buf.seek(0)
    content_type = f"image/{fmt.lower()}"
    return SimpleUploadedFile(name, buf.read(), content_type=content_type)


@pytest.mark.django_db
class TestCrossCollegeIsolation:
    def test_student_from_college_a_cannot_see_or_fetch_college_b_listings(
        self, colleges, categories, users
    ):
        listing_a = Listing.objects.create(
            seller=users["seller_a"],
            college=colleges["imsec"],
            category=categories["electronics"],
            title="Casio FX-991CW Calculator",
            description="Used for 2 semesters in engineering maths, works great.",
            price=85000,
            original_price=140000,
            condition=Listing.Condition.GOOD,
            age_months=8,
            status=Listing.Status.ACTIVE,
        )
        listing_b = Listing.objects.create(
            seller=users["student_b"],
            college=colleges["iitb"],
            category=categories["electronics"],
            title="Keychron Mechanical Keyboard",
            description="Wireless mechanical keyboard with brown switches.",
            price=450000,
            condition=Listing.Condition.LIKE_NEW,
            age_months=4,
            status=Listing.Status.ACTIVE,
        )

        client = APIClient()
        client.force_authenticate(user=users["buyer_a"])

        # 1. List endpoint only returns IMSEC listing
        list_res = client.get(reverse("listing-list"))
        assert list_res.status_code == status.HTTP_200_OK
        returned_ids = [item["id"] for item in list_res.data["results"]]
        assert listing_a.id in returned_ids
        assert listing_b.id not in returned_ids

        # 2. Direct detail fetch of IITB listing returns 404 for IMSEC student
        detail_res = client.get(
            reverse("listing-detail", kwargs={"listing_id": listing_b.id})
        )
        assert detail_res.status_code == status.HTTP_404_NOT_FOUND

        # 3. Wishlist add on IITB listing returns 404 for IMSEC student
        wish_res = client.post(
            reverse("listing-wishlist", kwargs={"listing_id": listing_b.id}),
            format="json",
        )
        assert wish_res.status_code == status.HTTP_404_NOT_FOUND


@pytest.mark.django_db
class TestListingCRUDAndPermissions:
    def test_create_listing_never_exposes_seller_email(self, categories, users):
        client = APIClient()
        client.force_authenticate(user=users["seller_a"])

        res = client.post(
            reverse("listing-list"),
            {
                "category_id": categories["books"].id,
                "title": "Higher Engineering Mathematics B.S. Grewal",
                "description": "Clean pages, no markings, latest edition for 1st & 2nd year.",
                "price": 35000,
                "original_price": 75000,
                "condition": "good",
                "age_months": 6,
                "status": "active",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED
        assert res.data["status"] == Listing.Status.ACTIVE
        assert "email" not in res.data["seller"]
        assert res.data["seller"]["full_name"] == "Aarav Seller"

    def test_non_seller_cannot_edit_or_archive_listing(
        self, colleges, categories, users
    ):
        listing = Listing.objects.create(
            seller=users["seller_a"],
            college=colleges["imsec"],
            category=categories["electronics"],
            title="Study Table Lamp",
            description="Rechargeable LED desk lamp with 3 brightness modes.",
            price=40000,
            condition=Listing.Condition.GOOD,
            age_months=5,
            status=Listing.Status.ACTIVE,
        )

        client = APIClient()
        client.force_authenticate(user=users["buyer_a"])

        patch_res = client.patch(
            reverse("listing-detail", kwargs={"listing_id": listing.id}),
            {"price": 10000},
            format="json",
        )
        assert patch_res.status_code == status.HTTP_403_FORBIDDEN

        del_res = client.delete(
            reverse("listing-detail", kwargs={"listing_id": listing.id})
        )
        assert del_res.status_code == status.HTTP_403_FORBIDDEN

        # Seller can update and soft-remove
        client.force_authenticate(user=users["seller_a"])
        seller_patch = client.patch(
            reverse("listing-detail", kwargs={"listing_id": listing.id}),
            {"price": 35000},
            format="json",
        )
        assert seller_patch.status_code == status.HTTP_200_OK
        assert seller_patch.data["price"] == 35000

        seller_del = client.delete(
            reverse("listing-detail", kwargs={"listing_id": listing.id})
        )
        assert seller_del.status_code == status.HTTP_204_NO_CONTENT
        listing.refresh_from_db()
        assert listing.status == Listing.Status.REMOVED


@pytest.mark.django_db
class TestImageUploadValidation:
    def test_upload_valid_image_and_enforce_max_6_limit(
        self, colleges, categories, users
    ):
        listing = Listing.objects.create(
            seller=users["seller_a"],
            college=colleges["imsec"],
            category=categories["electronics"],
            title="Logitech Wireless Mouse",
            description="Silent click mouse in working condition with receiver.",
            price=50000,
            condition=Listing.Condition.LIKE_NEW,
            age_months=3,
            status=Listing.Status.ACTIVE,
        )

        client = APIClient()
        client.force_authenticate(user=users["seller_a"])
        url = reverse("listing-image-upload", kwargs={"listing_id": listing.id})

        for i in range(6):
            img = make_test_image(name=f"photo_{i}.jpg")
            res = client.post(url, {"images": img}, format="multipart")
            assert res.status_code == status.HTTP_201_CREATED

        # 7th image must be rejected
        seventh_img = make_test_image(name="photo_7.jpg")
        res7 = client.post(url, {"images": seventh_img}, format="multipart")
        assert res7.status_code == status.HTTP_400_BAD_REQUEST
        assert "at most 6 images" in str(res7.data)

    def test_reject_non_image_upload(self, colleges, categories, users):
        listing = Listing.objects.create(
            seller=users["seller_a"],
            college=colleges["imsec"],
            category=categories["electronics"],
            title="USB-C Hub",
            description="Multiport adapter with HDMI and USB 3.0 ports.",
            price=90000,
            condition=Listing.Condition.GOOD,
            age_months=6,
            status=Listing.Status.ACTIVE,
        )

        client = APIClient()
        client.force_authenticate(user=users["seller_a"])
        url = reverse("listing-image-upload", kwargs={"listing_id": listing.id})

        fake_file = SimpleUploadedFile(
            "script.txt", b"not an image", content_type="text/plain"
        )
        res = client.post(url, {"images": fake_file}, format="multipart")
        assert res.status_code == status.HTTP_400_BAD_REQUEST


@pytest.mark.django_db
class TestFiltersSearchAndWishlist:
    def test_filters_and_wishlist_toggle(self, colleges, categories, users):
        l1 = Listing.objects.create(
            seller=users["seller_a"],
            college=colleges["imsec"],
            category=categories["electronics"],
            title="HP Gaming Laptop Pavilion",
            description="Ryzen 5, 16GB RAM, 512GB SSD, great for coding and CAD.",
            price=3800000,
            condition=Listing.Condition.GOOD,
            age_months=18,
            status=Listing.Status.ACTIVE,
        )
        Listing.objects.create(
            seller=users["seller_a"],
            college=colleges["imsec"],
            category=categories["books"],
            title="Operating Systems Galvin Textbook",
            description="Dinosaur book 9th edition in very good condition.",
            price=40000,
            condition=Listing.Condition.LIKE_NEW,
            age_months=4,
            status=Listing.Status.ACTIVE,
        )

        client = APIClient()
        client.force_authenticate(user=users["buyer_a"])

        # Filter by category slug
        cat_res = client.get(reverse("listing-list"), {"category": "electronics"})
        assert cat_res.status_code == status.HTTP_200_OK
        assert len(cat_res.data["results"]) == 1
        assert cat_res.data["results"][0]["id"] == l1.id

        # Filter by max_price
        price_res = client.get(reverse("listing-list"), {"max_price": 100000})
        assert len(price_res.data["results"]) == 1
        assert (
            price_res.data["results"][0]["title"]
            == "Operating Systems Galvin Textbook"
        )

        # Add to wishlist & verify is_wishlisted flag
        wish_add = client.post(
            reverse("listing-wishlist", kwargs={"listing_id": l1.id}),
            format="json",
        )
        assert wish_add.status_code == status.HTTP_201_CREATED
        assert Wishlist.objects.filter(user=users["buyer_a"], listing=l1).exists()

        detail_res = client.get(
            reverse("listing-detail", kwargs={"listing_id": l1.id})
        )
        assert detail_res.data["is_wishlisted"] is True

        # Remove from wishlist
        wish_del = client.delete(
            reverse("listing-wishlist", kwargs={"listing_id": l1.id})
        )
        assert wish_del.status_code == status.HTTP_200_OK
        assert not Wishlist.objects.filter(user=users["buyer_a"], listing=l1).exists()
