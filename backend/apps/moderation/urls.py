from django.urls import path

from apps.moderation.views import (
    BlockToggleView,
    ModerationReportDetailView,
    ModerationReportListView,
    ReportListCreateView,
)

urlpatterns = [
    path("reports/", ReportListCreateView.as_view(), name="report-list-create"),
    path("moderation/reports/", ModerationReportListView.as_view(), name="moderation-report-list"),
    path(
        "moderation/reports/<int:report_id>/",
        ModerationReportDetailView.as_view(),
        name="moderation-report-detail",
    ),
    path("blocks/<int:user_id>/", BlockToggleView.as_view(), name="block-toggle"),
]
