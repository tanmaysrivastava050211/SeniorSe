from rest_framework import generics, permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.notifications.models import Notification
from apps.notifications.serializers import NotificationSerializer


class NotificationListView(generics.ListAPIView):
    """GET /api/v1/notifications/ — List in-app notifications for authenticated user."""

    permission_classes = [permissions.IsAuthenticated]
    serializer_class = NotificationSerializer

    def get_queryset(self):
        return Notification.objects.filter(user=self.request.user)


class NotificationMarkReadView(APIView):
    """POST /api/v1/notifications/read/ — Mark all or specific notifications as read."""

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request: Request) -> Response:
        notification_id = request.data.get("id")
        if notification_id:
            Notification.objects.filter(user=request.user, id=notification_id).update(is_read=True)
        else:
            Notification.objects.filter(user=request.user, is_read=False).update(is_read=True)
        return Response({"status": "ok"}, status=status.HTTP_200_OK)
