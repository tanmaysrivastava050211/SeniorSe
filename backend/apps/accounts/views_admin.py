"""Admin management views for users, status controls, and campus listings."""

from django.db.models import Q
from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User, normalize_mobile_number
from apps.accounts.serializers import (
    AdminCreateUserSerializer,
    AdminOrderListSerializer,
    AdminUserListSerializer,
    AdminUserStatusUpdateSerializer,
)
from apps.colleges.models import College
from apps.core.permissions import IsAdminOnly
from apps.listings.models import Listing
from apps.listings.serializers import ListingDetailSerializer
from apps.orders.models import Order


class AdminUserListView(APIView):
    """GET /api/v1/admin/users/ — List all student & staff accounts.

    POST /api/v1/admin/users/ — Manually add a verified user account.
    """

    permission_classes = [permissions.IsAuthenticated, IsAdminOnly]

    def get(self, request: Request) -> Response:
        qs = User.objects.select_related("college").order_by("-created_at")

        search = request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(full_name__icontains=search)
                | Q(email__icontains=search)
                | Q(unique_id__icontains=search)
                | Q(mobile_number__icontains=search)
            )

        status_filter = request.query_params.get("status", "all").strip().lower()
        if status_filter == "active":
            qs = qs.filter(is_active=True, is_banned=False)
        elif status_filter == "suspended":
            qs = qs.filter(is_active=False)
        elif status_filter == "banned":
            qs = qs.filter(is_banned=True)

        role = request.query_params.get("role", "").strip()
        if role:
            qs = qs.filter(role=role)

        college_id = request.query_params.get("college_id")
        if college_id:
            qs = qs.filter(college_id=college_id)

        serializer = AdminUserListSerializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request: Request) -> Response:
        serializer = AdminCreateUserSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        email = validated["email"].lower().strip()
        if User.objects.filter(email=email).exists():
            return Response(
                {"detail": "An account with this email address already exists."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        college = None
        college_id = validated.get("college_id")
        if college_id:
            college = College.objects.filter(id=college_id, is_active=True).first()
            if not college:
                return Response(
                    {"detail": "Selected college is invalid or inactive."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            domain = email.split("@")[-1]
            college = College.objects.filter(email_domain=domain, is_active=True).first()

        role = validated.get("role", User.Role.STUDENT)
        is_staff = role == User.Role.ADMIN
        is_superuser = role == User.Role.ADMIN

        mobile_raw = normalize_mobile_number(validated.get("mobile_number") or "") or None
        if mobile_raw and User.objects.filter(mobile_number=mobile_raw).exists():
            return Response(
                {"detail": "An account with this mobile number already exists."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = User.objects.create(
            email=email,
            mobile_number=mobile_raw,
            full_name=validated["full_name"].strip(),
            college=college,
            role=role,
            hostel_or_dept=validated.get("hostel_or_dept", ""),
            study_year=validated.get("study_year"),
            is_active=validated.get("is_active", True),
            is_banned=False,
            is_email_verified=validated.get("is_email_verified", True),
            is_staff=is_staff,
            is_superuser=is_superuser,
        )
        user.set_password(validated["password"])
        user.save()

        return Response(AdminUserListSerializer(user).data, status=status.HTTP_201_CREATED)


class AdminUserDetailView(APIView):
    """PATCH /api/v1/admin/users/<id>/ — Suspend, activate, ban, or change role."""

    permission_classes = [permissions.IsAuthenticated, IsAdminOnly]

    def patch(self, request: Request, user_id: int) -> Response:
        user = User.objects.filter(id=user_id).first()
        if not user:
            return Response({"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        if user.id == request.user.id:
            return Response(
                {"detail": "You cannot suspend or ban your own administrator account."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = AdminUserStatusUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        validated = serializer.validated_data

        if "is_active" in validated:
            user.is_active = validated["is_active"]
        if "is_banned" in validated:
            user.is_banned = validated["is_banned"]
        if "role" in validated:
            user.role = validated["role"]
            user.is_staff = user.role == User.Role.ADMIN
            user.is_superuser = user.role == User.Role.ADMIN

        user.save()
        return Response(AdminUserListSerializer(user).data, status=status.HTTP_200_OK)


class AdminListingListView(APIView):
    """GET /api/v1/admin/listings/ — List all campus listings/projects across colleges."""

    permission_classes = [permissions.IsAuthenticated, IsAdminOnly]

    def get(self, request: Request) -> Response:
        qs = Listing.objects.select_related("seller", "category", "college").prefetch_related(
            "images"
        ).order_by("-created_at")

        search = request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(description__icontains=search))

        status_param = request.query_params.get("status", "").strip()
        if status_param:
            qs = qs.filter(status=status_param)

        college_id = request.query_params.get("college_id")
        if college_id:
            qs = qs.filter(college_id=college_id)

        category_id = request.query_params.get("category_id")
        if category_id:
            qs = qs.filter(category_id=category_id)

        serializer = ListingDetailSerializer(qs, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


class AdminListingActionView(APIView):
    """PATCH / DELETE /api/v1/admin/listings/<id>/ — Update status or remove listing."""

    permission_classes = [permissions.IsAuthenticated, IsAdminOnly]

    def patch(self, request: Request, listing_id: int) -> Response:
        listing = Listing.objects.filter(id=listing_id).first()
        if not listing:
            return Response({"detail": "Listing not found."}, status=status.HTTP_404_NOT_FOUND)

        new_status = request.data.get("status")
        if new_status and new_status in Listing.Status.values:
            listing.status = new_status
            listing.save()
            return Response(ListingDetailSerializer(listing).data, status=status.HTTP_200_OK)

        return Response({"detail": "Invalid status value."}, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request: Request, listing_id: int) -> Response:
        listing = Listing.objects.filter(id=listing_id).first()
        if not listing:
            return Response({"detail": "Listing not found."}, status=status.HTTP_404_NOT_FOUND)

        listing.status = Listing.Status.REMOVED
        listing.save()
        return Response({"detail": "Listing removed successfully."}, status=status.HTTP_200_OK)


class AdminOrderListView(APIView):
    """GET /api/v1/admin/orders/ — List all ongoing and past campus orders with party details."""

    permission_classes = [permissions.IsAuthenticated, IsAdminOnly]

    def get(self, request: Request) -> Response:
        user = request.user
        qs = Order.objects.select_related(
            "listing", "buyer", "seller", "college"
        ).prefetch_related("listing__images").order_by("-created_at")

        if user.college and not user.is_superuser:
            qs = qs.filter(college=user.college)

        status_param = request.query_params.get("status", "").strip().lower()
        if status_param == "ongoing":
            qs = qs.filter(status__in=[Order.Status.CREATED, Order.Status.PAID])
        elif status_param == "completed":
            qs = qs.filter(status__in=[Order.Status.COMPLETED, Order.Status.PAYOUT_RELEASED])
        elif status_param == "disputed":
            qs = qs.filter(status=Order.Status.DISPUTED)
        elif status_param and status_param != "all":
            qs = qs.filter(status=status_param)

        search = request.query_params.get("search", "").strip()
        if search:
            qs = qs.filter(
                Q(listing__title__icontains=search)
                | Q(buyer__full_name__icontains=search)
                | Q(buyer__email__icontains=search)
                | Q(seller__full_name__icontains=search)
                | Q(seller__email__icontains=search)
            )

        serializer = AdminOrderListSerializer(qs, many=True, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)

