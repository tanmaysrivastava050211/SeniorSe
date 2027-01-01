"""Shared field and upload validators."""

from django.core.exceptions import ValidationError


def validate_positive_paise(value: int) -> None:
    """Ensure money value in paise is strictly positive."""
    if value <= 0:
        raise ValidationError("Amount in paise must be greater than zero.")
