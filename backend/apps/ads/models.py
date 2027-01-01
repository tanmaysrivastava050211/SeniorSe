from django.db import models

from apps.colleges.models import College
from apps.core.models import TimeStampedModel
from apps.listings.models import Listing


class Boost(TimeStampedModel):
    class Plan(models.TextChoices):
        THREE_DAYS = "3_days", "3 Days (₹19)"
        SEVEN_DAYS = "7_days", "7 Days (₹39)"
        FOURTEEN_DAYS = "14_days", "14 Days (₹69)"

    class Status(models.TextChoices):
        ACTIVE = "active", "Active"
        EXPIRED = "expired", "Expired"

    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="boosts")
    plan = models.CharField(max_length=20, choices=Plan.choices, default=Plan.SEVEN_DAYS)
    amount = models.PositiveIntegerField(help_text="Boost fee in paise")
    payment_id = models.CharField(max_length=120, blank=True, default="")
    starts_at = models.DateTimeField()
    ends_at = models.DateTimeField()
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.ACTIVE, db_index=True
    )

    def __str__(self) -> str:
        return f"Boost for Listing #{self.listing_id} ({self.plan})"


class Sponsor(TimeStampedModel):
    class Placement(models.TextChoices):
        HOME_TOP = "home_top", "Home Top Banner"
        BROWSE_INLINE = "browse_inline", "Browse Inline Banner"

    name = models.CharField(max_length=150)
    banner_image = models.URLField(max_length=500, blank=True, default="")
    link_url = models.URLField(max_length=500, blank=True, default="")
    college = models.ForeignKey(
        College,
        on_delete=models.CASCADE,
        null=True,
        blank=True,
        related_name="sponsors",
        help_text="Null means displayed to all partner campuses.",
    )
    placement = models.CharField(
        max_length=30, choices=Placement.choices, default=Placement.HOME_TOP
    )
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True, db_index=True)
    impressions = models.PositiveIntegerField(default=0)
    clicks = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"Sponsor: {self.name} ({self.placement})"
