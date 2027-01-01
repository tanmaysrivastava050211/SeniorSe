from django.conf import settings
from django.db import models

from apps.core.models import TimeStampedModel
from apps.orders.models import Order


class Payment(TimeStampedModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="payments")
    payment_id = models.CharField(max_length=120, unique=True)
    amount = models.PositiveIntegerField(help_text="Amount in paise")
    status = models.CharField(max_length=30, default="captured")
    raw_payload = models.JSONField(default=dict, blank=True)

    def __str__(self) -> str:
        return f"Payment #{self.id} for Order #{self.order_id}"


class Payout(TimeStampedModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="payouts")
    seller = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT)
    amount = models.PositiveIntegerField(help_text="Payout amount in paise")
    status = models.CharField(max_length=30, default="pending")
    transfer_id = models.CharField(max_length=120, blank=True, default="")
    released_at = models.DateTimeField(null=True, blank=True)

    def __str__(self) -> str:
        return f"Payout #{self.id} to User #{self.seller_id}"


class RefundRecord(TimeStampedModel):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="refunds")
    amount = models.PositiveIntegerField(help_text="Refund amount in paise")
    refund_id = models.CharField(max_length=120, blank=True, default="")
    reason = models.TextField(blank=True, default="")
    status = models.CharField(max_length=30, default="processed")

    def __str__(self) -> str:
        return f"Refund #{self.id} for Order #{self.order_id}"
