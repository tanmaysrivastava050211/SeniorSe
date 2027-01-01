from rest_framework import permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsVerifiedStudent
from apps.reviews.models import Review
from apps.reviews.serializers import CreateReviewSerializer, ReviewSerializer
from apps.reviews.services import create_order_review


class OrderReviewView(APIView):
    """POST /api/v1/orders/<order_id>/review/ — Submit review after completion."""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]

    def post(self, request: Request, order_id: int) -> Response:
        serializer = CreateReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = create_order_review(
            reviewer=request.user,
            order_id=order_id,
            rating=serializer.validated_data["rating"],
            comment=serializer.validated_data.get("comment", ""),
        )
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)


class UserReviewsListView(APIView):
    """GET /api/v1/users/<user_id>/reviews/ — View public reviews received by student."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request: Request, user_id: int) -> Response:
        reviews = Review.objects.filter(reviewee_id=user_id).select_related("reviewer", "reviewee")
        return Response(ReviewSerializer(reviews, many=True).data, status=status.HTTP_200_OK)
