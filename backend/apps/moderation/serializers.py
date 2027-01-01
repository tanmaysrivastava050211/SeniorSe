from rest_framework import serializers

from apps.accounts.models import User
from apps.accounts.serializers import UserProfileSerializer
from apps.listings.models import Listing
from apps.moderation.models import Block, Report


class ReportSerializer(serializers.ModelSerializer):
    reporter = UserProfileSerializer(read_only=True)
    resolved_by = UserProfileSerializer(read_only=True)
    target_info = serializers.SerializerMethodField()

    class Meta:
        model = Report
        fields = (
            "id",
            "reporter",
            "target_type",
            "target_id",
            "target_info",
            "reason",
            "details",
            "status",
            "resolved_by",
            "resolution_note",
            "created_at",
            "updated_at",
        )
        read_only_fields = ("id", "reporter", "resolved_by", "created_at", "updated_at")

    def get_target_info(self, obj) -> dict:
        if obj.target_type == Report.TargetType.LISTING:
            listing = Listing.objects.filter(id=obj.target_id).select_related("seller").first()
            if listing:
                cover = listing.images.filter(is_cover=True).first() or listing.images.first()
                cover_url = cover.image.url if cover and cover.image else None
                return {
                    "title": listing.title,
                    "price": listing.price,
                    "status": listing.status,
                    "cover_image": cover_url,
                    "seller_id": listing.seller_id,
                    "seller_name": listing.seller.full_name,
                }
            return {"title": f"Listing #{obj.target_id} (Deleted)", "status": "deleted"}
        elif obj.target_type == Report.TargetType.USER:
            target_user = User.objects.filter(id=obj.target_id).first()
            if target_user:
                return {
                    "full_name": target_user.full_name,
                    "email": target_user.email,
                    "role": target_user.role,
                    "is_active": target_user.is_active,
                    "is_banned": target_user.is_banned,
                }
            return {"full_name": f"User #{obj.target_id} (Deleted)"}
        return {}



class CreateReportSerializer(serializers.Serializer):
    target_type = serializers.ChoiceField(choices=Report.TargetType.choices)
    target_id = serializers.IntegerField(min_value=1)
    reason = serializers.ChoiceField(choices=Report.Reason.choices)
    details = serializers.CharField(
        required=False, allow_blank=True, default="", max_length=1500
    )


class UpdateReportStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Report.Status.choices)
    resolution_note = serializers.CharField(
        required=False, allow_blank=True, default="", max_length=1500
    )
    action = serializers.ChoiceField(
        choices=["none", "delist_listing", "suspend_user"],
        required=False,
        default="none",
    )


class BlockSerializer(serializers.ModelSerializer):
    blocked = UserProfileSerializer(read_only=True)

    class Meta:
        model = Block
        fields = ("id", "blocked", "created_at")
        read_only_fields = fields
