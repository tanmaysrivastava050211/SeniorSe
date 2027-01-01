"""Serializers for the colleges app."""

from rest_framework import serializers

from .models import College


class CollegeSerializer(serializers.ModelSerializer):
    """Public representation of an active College."""

    class Meta:
        model = College
        fields = (
            "id",
            "name",
            "slug",
            "email_domain",
            "city",
            "state",
        )
        read_only_fields = fields
