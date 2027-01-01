import secrets
from datetime import timedelta

from django.db.models import F, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.ads.models import Boost, Sponsor
from apps.ads.serializers import CreateBoostSerializer, SponsorSerializer
from apps.core.permissions import IsVerifiedStudent
from apps.listings.models import Listing

PLAN_PRICES = {
    Boost.Plan.THREE_DAYS: (3, 1900),
    Boost.Plan.SEVEN_DAYS: (7, 3900),
    Boost.Plan.FOURTEEN_DAYS: (14, 6900),
}


class SponsorListView(APIView):
    """GET /api/v1/sponsors/?placement=home_top — Active sponsors for user's campus."""

    permission_classes = [permissions.AllowAny]

    def get(self, request: Request) -> Response:
        placement = request.query_params.get("placement", Sponsor.Placement.HOME_TOP)
        college_id = None
        if request.user and request.user.is_authenticated and request.user.college_id:
            college_id = request.user.college_id

        qs = Sponsor.objects.filter(is_active=True, placement=placement)
        if college_id:
            qs = qs.filter(Q(college__isnull=True) | Q(college_id=college_id))
        else:
            qs = qs.filter(college__isnull=True)

        # Track impression
        qs.update(impressions=F("impressions") + 1)
        return Response(SponsorSerializer(qs, many=True).data, status=status.HTTP_200_OK)


class SponsorClickView(APIView):
    """POST /api/v1/sponsors/<id>/click/ — Track clicks on sponsored campus banners."""

    permission_classes = [permissions.AllowAny]

    def post(self, request: Request, sponsor_id: int) -> Response:
        sponsor = get_object_or_404(Sponsor, id=sponsor_id)
        Sponsor.objects.filter(id=sponsor_id).update(clicks=F("clicks") + 1)
        return Response({"status": "ok", "target_url": sponsor.link_url}, status=status.HTTP_200_OK)


class ListingBoostView(APIView):
    """POST /api/v1/listings/<listing_id>/boost/ — Boost a campus listing for higher visibility."""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]

    def post(self, request: Request, listing_id: int) -> Response:
        listing = get_object_or_404(Listing, id=listing_id, college=request.user.college)
        if listing.seller_id != request.user.id and not request.user.is_staff:
            raise PermissionDenied("Only the seller can boost this listing.")

        serializer = CreateBoostSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        plan = serializer.validated_data["plan"]
        days, amount_paise = PLAN_PRICES.get(plan, (7, 3900))

        now = timezone.now()
        ends_at = now + timedelta(days=days)

        boost = Boost.objects.create(
            listing=listing,
            plan=plan,
            amount=amount_paise,
            payment_id=f"demo_boost_{secrets.token_hex(6)}",
            starts_at=now,
            ends_at=ends_at,
            status=Boost.Status.ACTIVE,
        )

        listing.is_boosted = True
        listing.boost_expires_at = ends_at
        listing.save(update_fields=["is_boosted", "boost_expires_at", "updated_at"])

        return Response(
            {
                "status": "active",
                "boost_id": boost.id,
                "plan": plan,
                "amount_paise": amount_paise,
                "expires_at": ends_at.isoformat(),
            },
            status=status.HTTP_201_CREATED,
        )
