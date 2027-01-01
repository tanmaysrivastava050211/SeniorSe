from decimal import Decimal
from typing import Any

from apps.listings.models import Category, Listing

CONDITION_FACTORS = {
    "like_new": Decimal("1.00"),
    "good": Decimal("0.85"),
    "fair": Decimal("0.65"),
    "needs_repair": Decimal("0.40"),
}


def calculate_ai_price_suggestion(
    *,
    category_id: int,
    original_price: int,
    condition: str,
    age_months: int,
    college_id: int | None = None,
) -> dict[str, Any]:
    """Calculate fair recommended market price in paise using rule-based depreciation.

    Formula from README Section 10.1:
    suggested = original_price × (1 − depreciation_rate)^(age_years) × condition_factor
    """
    try:
        category = Category.objects.get(id=category_id)
        depreciation_rate = category.depreciation_rate or Decimal("0.25")
    except Category.DoesNotExist:
        depreciation_rate = Decimal("0.25")

    age_years = max(0, age_months) / 12.0
    cond_factor = CONDITION_FACTORS.get(condition, Decimal("0.85"))

    retention_rate = float(Decimal("1.0") - depreciation_rate)
    depreciated_multiplier = (retention_rate**age_years) * float(cond_factor)

    raw_suggested = round(original_price * depreciated_multiplier)

    # Apply 10% floor rule from README Section 10.1
    floor_price = int(original_price * 0.10)
    suggested = max(floor_price, raw_suggested)

    # Optional blend with median of sold listings if >= 5 sold exist
    sold_qs = Listing.objects.filter(category_id=category_id, status=Listing.Status.SOLD)
    if college_id:
        sold_qs = sold_qs.filter(college_id=college_id)

    sold_count = sold_qs.count()
    if sold_count >= 5:
        prices = list(sold_qs.values_list("price", flat=True).order_by("price"))
        median_sold = prices[len(prices) // 2]
        # Blend 70% formula + 30% sold history
        suggested = int((suggested * 0.70) + (median_sold * 0.30))

    low = int(suggested * 0.90)
    high = int(suggested * 1.10)

    cond_label = condition.replace("_", " ").title()
    explanation = (
        f"Based on standard depreciation ({int(depreciation_rate * 100)}%/yr), "
        f"{age_months} months of usage, and '{cond_label}' condition."
    )

    return {
        "suggested": suggested,
        "low": low,
        "high": high,
        "explanation": explanation,
        "depreciation_rate": str(depreciation_rate),
    }
