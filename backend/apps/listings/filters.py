"""Django-filter filterset for browsing campus listings."""

from django.db.models import QuerySet
from django_filters import rest_framework as filters

from .models import Listing


class ListingFilter(filters.FilterSet):
    """Filter listings by category slug/id, paise price range, and condition."""

    category = filters.CharFilter(method="filter_category")
    min_price = filters.NumberFilter(field_name="price", lookup_expr="gte")
    max_price = filters.NumberFilter(field_name="price", lookup_expr="lte")
    condition = filters.ChoiceFilter(choices=Listing.Condition.choices)

    class Meta:
        model = Listing
        fields = ["category", "min_price", "max_price", "condition"]

    def filter_category(
        self, queryset: QuerySet[Listing], name: str, value: str
    ) -> QuerySet[Listing]:
        val = (value or "").strip()
        if not val:
            return queryset
        if val.isdigit():
            return queryset.filter(category_id=int(val))
        return queryset.filter(category__slug=val)
