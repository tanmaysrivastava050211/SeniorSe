from django.conf import settings
from django.db import models

from apps.colleges.models import College
from apps.core.models import TimeStampedModel
from apps.listings.models import Listing


class Order(TimeStampedModel):
    """Order model managing escrow payment, handover verification, and commission."""

    class Status(models.TextChoices):
        CREATED = "created", "Created"
        PAID = "paid", "Paid (Funds Held)"
        COMPLETED = "completed", "Completed (Handover Done)"
        PAYOUT_RELEASED = "payout_released", "Payout Released"
        DISPUTED = "disputed", "Disputed"
        REFUNDED = "refunded", "Refunded"
        CANCELLED = "cancelled", "Cancelled"

    listing = models.ForeignKey(
        Listing,
        on_delete=models.PROTECT,
        related_name="orders",
    )
    buyer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="bought_orders",
    )
    seller = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name="sold_orders",
    )
    college = models.ForeignKey(
        College,
        on_delete=models.PROTECT,
        related_name="orders",
    )
    amount = models.PositiveIntegerField(
        help_text="Agreed item price in paise (₹1 = 100 paise).",
    )
    commission_amount = models.PositiveIntegerField(
        default=0,
        help_text="Platform commission in paise (default 5%).",
    )
    seller_payout = models.PositiveIntegerField(
        default=0,
        help_text="Net payout to seller in paise (amount - commission).",
    )
    status = models.CharField(
        max_length=25,
        choices=Status.choices,
        default=Status.CREATED,
        db_index=True,
    )
    handover_code_hash = models.CharField(
        max_length=64,
        help_text="SHA-256 hash of the 6-digit physical handover code.",
    )
    buyer_handover_code = models.CharField(
        max_length=6,
        help_text="6-digit plain handover code displayed strictly to the buyer.",
    )
    handover_code_attempts = models.PositiveSmallIntegerField(default=0)
    paid_at = models.DateTimeField(null=True, blank=True)
    handed_over_at = models.DateTimeField(null=True, blank=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)
    dispute_reason = models.TextField(null=True, blank=True)
    demo_payment_id = models.CharField(max_length=100, blank=True, default="")

    class Meta:
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["college", "status", "-created_at"]),
            models.Index(fields=["buyer", "-created_at"]),
            models.Index(fields=["seller", "-created_at"]),
        ]

    def __str__(self) -> str:
        return f"Order #{self.id} ({self.listing.title} - {self.status})"
