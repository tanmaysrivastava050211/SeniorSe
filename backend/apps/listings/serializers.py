"""Serializers for Categories, Listings, ListingImages, and Wishlists.

Hard Rule #2: Never expose any user's email or phone number.
"""

from typing import Any

from rest_framework import serializers

from apps.accounts.models import User

from .models import Category, Listing, ListingImage


class CategorySerializer(serializers.ModelSerializer):
    """Category representation including yearly depreciation_rate."""

    class Meta:
        model = Category
        fields = (
            "id",
            "name",
            "slug",
            "icon",
            "parent",
            "depreciation_rate",
        )
        read_only_fields = fields


class SellerSummarySerializer(serializers.ModelSerializer):
    """Public seller info shown on a listing (NEVER exposes email or phone)."""

    class Meta:
        model = User
        fields = (
            "id",
            "full_name",
            "hostel_or_dept",
            "study_year",
            "avatar",
            "trust_score",
        )
        read_only_fields = fields


class ListingImageSerializer(serializers.ModelSerializer):
    """Image representation for a Listing."""

    class Meta:
        model = ListingImage
        fields = ("id", "image", "position", "is_cover", "created_at")
        read_only_fields = fields


class ListingCardSerializer(serializers.ModelSerializer):
    """Compact serializer for listing grids, my-listings, and wishlists."""

    category = CategorySerializer(read_only=True)
    seller = SellerSummarySerializer(read_only=True)
    images = ListingImageSerializer(many=True, read_only=True)
    cover_image = serializers.SerializerMethodField()
    is_wishlisted = serializers.SerializerMethodField()

    class Meta:
        model = Listing
        fields = (
            "id",
            "title",
            "price",
            "original_price",
            "condition",
            "age_months",
            "status",
            "is_negotiable",
            "is_boosted",
            "views_count",
            "category",
            "seller",
            "cover_image",
            "images",
            "is_wishlisted",
            "created_at",
        )
        read_only_fields = fields

    def get_cover_image(self, obj: Listing) -> str | None:
        images = list(obj.images.all())
        if not images:
            return None
        cover = next((img for img in images if img.is_cover), images[0])
        request = self.context.get("request")
        if request and cover.image:
            return request.build_absolute_uri(cover.image.url)
        return cover.image.url if cover.image else None

    def get_is_wishlisted(self, obj: Listing) -> bool:
        wishlisted_ids: set[int] | None = self.context.get("wishlisted_ids")
        if wishlisted_ids is not None:
            return obj.id in wishlisted_ids
        request = self.context.get("request")
        if request and request.user and request.user.is_authenticated:
            return obj.wishlisted_by.filter(user_id=request.user.id).exists()
        return False


class ListingDetailSerializer(ListingCardSerializer):
    """Full listing detail representation."""

    class Meta(ListingCardSerializer.Meta):
        fields = ListingCardSerializer.Meta.fields + (
            "description",
            "ai_suggested_price",
            "boost_expires_at",
            "sold_at",
            "updated_at",
        )
        read_only_fields = fields


class ListingWriteSerializer(serializers.ModelSerializer):
    """Input serializer for creating or updating a listing."""

    category_id = serializers.PrimaryKeyRelatedField(
        queryset=Category.objects.all(),
        source="category",
    )

    class Meta:
        model = Listing
        fields = (
            "category_id",
            "title",
            "description",
            "price",
            "original_price",
            "condition",
            "age_months",
            "status",
            "is_negotiable",
        )

    def validate_status(self, value: str) -> str:
        if value not in (Listing.Status.DRAFT, Listing.Status.ACTIVE):
            raise serializers.ValidationError(
                "Status can only be set to 'draft' or 'active' by the seller."
            )
        return value

    def validate(self, attrs: dict[str, Any]) -> dict[str, Any]:
        price = attrs.get("price", getattr(self.instance, "price", None))
        original_price = attrs.get(
            "original_price", getattr(self.instance, "original_price", None)
        )
        if (
            price is not None
            and original_price is not None
            and original_price < price
        ):
            raise serializers.ValidationError(
                {
                    "original_price": "Original price cannot be less than the asking price."
                }
            )
        return attrs
