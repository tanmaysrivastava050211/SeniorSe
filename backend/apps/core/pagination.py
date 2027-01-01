"""Standard pagination classes for CampKart APIs."""

from rest_framework.pagination import PageNumberPagination


class StandardResultsSetPagination(PageNumberPagination):
    """Default 20 items per page, configurable up to 50."""

    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50
