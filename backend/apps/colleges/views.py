"""Views for the colleges app."""

from django.db.models import QuerySet
from rest_framework.generics import ListAPIView
from rest_framework.permissions import AllowAny

from .models import College
from .serializers import CollegeSerializer


class CollegeListView(ListAPIView):
    """GET /api/v1/colleges/ — Return all active colleges for signup."""

    serializer_class = CollegeSerializer
    permission_classes = [AllowAny]
    pagination_class = None

    def get_queryset(self) -> QuerySet[College]:
        return College.objects.filter(is_active=True).order_by("name")
