"""Category, Listing, ListingImage, and Wishlist models for CampKart."""

from decimal import Decimal

from django.conf import settings
from django.core.validators import MaxLengthValidator, MinValueValidator
from django.db import models

from apps.colleges.models import College
from apps.core.models import TimeStampedModel


class Category(TimeStampedModel):
    """Product category with yearly depreciation rate for AI price suggestions."""

    name = models.CharField(max_length=100)
    slug = models.SlugField(max_length=100, unique=True)
    icon = models.CharField(max_length=60, blank=True, default="package")
    parent = models.ForeignKey(
        "self",
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="subcategories",
    )
    depreciation_rate = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        default=Decimal("0.25"),
        help_text="Yearly depreciation rate (e.g. 0.25 = 25% per year).",
    )

    class Meta:
        verbose_name_plural = "Categories"
        ordering = ["id"]

    def __str__(self) -> str:
        return self.name


class Listing(TimeStampedModel):
    """Campus-scoped item listing. All monetary values are in integer paise."""

    class Condition(models.TextChoices):
        LIKE_NEW = "like_new", "Like New"
        GOOD = "good", "Good"
        FAIR = "fair", "Fair"
        NEEDS_REPAIR = "needs_repair", "Needs Repair"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        ACTIVE = "active", "Active"
        RESERVED = "reserved", "Reserved"
        SOLD = "sold", "Sold"
        REMOVED = "removed", "Removed"

    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="listings",
    )
    college = models.ForeignKey(
        College,
        on_delete=models.PROTECT,
        related_name="listings",
        help_text="Copied from seller; all queries filter by this.",
    )
    category = models.ForeignKey(
        Category,
        on_delete=models.PROTECT,
        related_name="listings",
    )
    title = models.CharField(max_length=120)
    description = models.TextField(validators=[MaxLengthValidator(2000)])
    price = models.PositiveIntegerField(
        validators=[MinValueValidator(100)],
        help_text="Asking price in paise (₹1 = 100 paise).",
    )
    original_price = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Optional original MRP in paise.",
    )
    condition = models.CharField(
        max_length=20,
        choices=Condition.choices,
        default=Condition.GOOD,
    )
    age_months = models.PositiveSmallIntegerField(
        default=0,
        help_text="How old the item is in months.",
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
        db_index=True,
    )
    is_negotiable = models.BooleanField(default=False)
    ai_suggested_price = models.PositiveIntegerField(
        null=True,
        blank=True,
        help_text="Suggested price in paise from the AI price engine.",
    )
    views_count = models.PositiveIntegerField(default=0)
    is_boosted = models.BooleanField(default=False)
    boost_expires_at = models.DateTimeField(null=True, blank=True)
    sold_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-is_boosted", "-created_at"]
        indexes = [
            models.Index(
                fields=["college", "status", "-created_at"],
                name="idx_listing_col_stat_created",
            ),
            models.Index(
                fields=["category", "status"],
                name="idx_listing_cat_status",
            ),
            models.Index(
                fields=["is_boosted", "boost_expires_at"],
                name="idx_listing_boost",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.title} ({self.college.slug})"


class ListingImage(TimeStampedModel):
    """Validated and Pillow re-encoded image for a Listing (max 6 per listing)."""

    listing = models.ForeignKey(
        Listing,
        on_delete=models.CASCADE,
        related_name="images",
    )
    image = models.ImageField(upload_to="listings/%Y/%m/")
    position = models.PositiveSmallIntegerField(default=0)
    is_cover = models.BooleanField(default=False)

    class Meta:
        ordering = ["position", "id"]

    def __str__(self) -> str:
        return f"Image #{self.position} for Listing #{self.listing_id}"


class Wishlist(TimeStampedModel):
    """Student bookmark for an active listing within their college."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="wishlist_items",
    )
    listing = models.ForeignKey(
        Listing,
        on_delete=models.CASCADE,
        related_name="wishlisted_by",
    )

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["user", "listing"],
                name="unique_user_listing_wishlist",
            )
        ]

    def __str__(self) -> str:
        return f"Wishlist(User#{self.user_id} -> Listing#{self.listing_id})"
