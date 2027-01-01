from rest_framework import serializers

from apps.ads.models import Boost, Sponsor


class SponsorSerializer(serializers.ModelSerializer):
    class Meta:
        model = Sponsor
        fields = (
            "id",
            "name",
            "banner_image",
            "link_url",
            "placement",
            "college",
            "is_active",
        )
        read_only_fields = fields


class CreateBoostSerializer(serializers.Serializer):
    plan = serializers.ChoiceField(choices=Boost.Plan.choices, default=Boost.Plan.SEVEN_DAYS)
