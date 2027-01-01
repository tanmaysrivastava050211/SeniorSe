from rest_framework import serializers

from apps.accounts.serializers import UserProfileSerializer
from apps.listings.serializers import ListingCardSerializer
from apps.orders.models import Order


class OrderSerializer(serializers.ModelSerializer):
    """Detailed Order serializer with strict privacy and buyer-only handover code."""

    listing = ListingCardSerializer(read_only=True)
    buyer = UserProfileSerializer(read_only=True)
    seller = UserProfileSerializer(read_only=True)
    handover_code = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = (
            "id",
            "listing",
            "buyer",
            "seller",
            "amount",
            "commission_amount",
            "seller_payout",
            "status",
            "handover_code",
            "handover_code_attempts",
            "paid_at",
            "handed_over_at",
            "completed_at",
            "cancelled_at",
            "dispute_reason",
            "demo_payment_id",
            "created_at",
            "updated_at",
        )
        read_only_fields = fields

    def get_handover_code(self, obj: Order) -> str | None:
        """Handover code is confidential and displayed exclusively to the buyer."""
        request = self.context.get("request")
        if not request or not request.user or not request.user.is_authenticated:
            return None

        # Only the buyer sees the handover code
        if request.user.id == obj.buyer_id:
            return obj.buyer_handover_code
        return None


class CreateOrderSerializer(serializers.Serializer):
    listing_id = serializers.IntegerField(required=True)


class DemoPaySerializer(serializers.Serializer):
    payment_id = serializers.CharField(required=False, allow_blank=True, default="")


class HandoverCodeVerifySerializer(serializers.Serializer):
    code = serializers.CharField(required=True, min_length=6, max_length=6)


class DisputeSerializer(serializers.Serializer):
    reason = serializers.CharField(required=True, min_length=10, max_length=1000)
