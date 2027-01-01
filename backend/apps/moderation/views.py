from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.core.permissions import IsVerifiedStudent
from apps.listings.models import Listing
from apps.moderation.models import Block, Report
from apps.moderation.serializers import (
    BlockSerializer,
    CreateReportSerializer,
    ReportSerializer,
    UpdateReportStatusSerializer,
)


class ReportListCreateView(APIView):
    """POST /api/v1/reports/ — Submit a report."""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]

    def post(self, request: Request) -> Response:
        serializer = CreateReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        report = Report.objects.create(
            reporter=request.user,
            target_type=serializer.validated_data["target_type"],
            target_id=serializer.validated_data["target_id"],
            reason=serializer.validated_data["reason"],
            details=serializer.validated_data.get("details", ""),
        )
        return Response(ReportSerializer(report).data, status=status.HTTP_201_CREATED)


class ModerationReportListView(generics.ListAPIView):
    """GET /api/v1/moderation/reports/ — Moderator view of campus reports."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ReportSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role not in (User.Role.MODERATOR, User.Role.ADMIN) and not user.is_staff:
            raise PermissionDenied("Moderator privileges required.")
        return Report.objects.all().select_related("reporter", "resolved_by")


class ModerationReportDetailView(APIView):
    """PATCH /api/v1/moderation/reports/<id>/ — Moderator resolves or dismisses report."""

    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request: Request, report_id: int) -> Response:
        user = request.user
        if user.role not in (User.Role.MODERATOR, User.Role.ADMIN) and not user.is_staff:
            raise PermissionDenied("Moderator privileges required.")

        report = get_object_or_404(Report, id=report_id)
        serializer = UpdateReportStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        action = serializer.validated_data.get("action", "none")
        if action == "delist_listing" and report.target_type == Report.TargetType.LISTING:
            listing = Listing.objects.filter(id=report.target_id).first()
            if listing:
                listing.status = Listing.Status.REMOVED
                listing.save()
        elif action == "suspend_user":
            if report.target_type == Report.TargetType.USER:
                target_user = User.objects.filter(id=report.target_id).first()
                if target_user:
                    target_user.is_active = False
                    target_user.is_banned = True
                    target_user.save()
            elif report.target_type == Report.TargetType.LISTING:
                listing = (
                    Listing.objects.filter(id=report.target_id)
                    .select_related("seller")
                    .first()
                )
                if listing and listing.seller:
                    listing.seller.is_active = False
                    listing.seller.is_banned = True
                    listing.seller.save()

        report.status = serializer.validated_data["status"]
        if serializer.validated_data.get("resolution_note"):
            report.resolution_note = serializer.validated_data["resolution_note"]
        report.resolved_by = user
        report.save(update_fields=["status", "resolution_note", "resolved_by", "updated_at"])

        return Response(ReportSerializer(report).data, status=status.HTTP_200_OK)


class BlockToggleView(APIView):
    """POST / DELETE /api/v1/blocks/<user_id>/ — Block or unblock another student."""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]

    def post(self, request: Request, user_id: int) -> Response:
        if request.user.id == user_id:
            raise ValidationError("You cannot block yourself.")

        target_user = get_object_or_404(User, id=user_id)
        block, _ = Block.objects.get_or_create(blocker=request.user, blocked=target_user)
        return Response(BlockSerializer(block).data, status=status.HTTP_201_CREATED)

    def delete(self, request: Request, user_id: int) -> Response:
        Block.objects.filter(blocker=request.user, blocked_id=user_id).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
