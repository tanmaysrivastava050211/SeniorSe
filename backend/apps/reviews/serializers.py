from rest_framework import serializers

from apps.accounts.serializers import UserProfileSerializer
from apps.reviews.models import Review


class ReviewSerializer(serializers.ModelSerializer):
    reviewer = UserProfileSerializer(read_only=True)
    reviewee = UserProfileSerializer(read_only=True)

    class Meta:
        model = Review
        fields = (
            "id",
            "order_id",
            "reviewer",
            "reviewee",
            "rating",
            "comment",
            "created_at",
        )
        read_only_fields = fields


class CreateReviewSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5, required=True)
    comment = serializers.CharField(required=False, allow_blank=True, default="", max_length=1000)
