from django.db.models import Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.permissions import IsVerifiedStudent
from apps.orders.models import Order
from apps.orders.serializers import (
    CreateOrderSerializer,
    DemoPaySerializer,
    DisputeSerializer,
    HandoverCodeVerifySerializer,
    OrderSerializer,
)
from apps.orders.services import (
    cancel_order,
    create_order,
    process_demo_payment,
    raise_order_dispute,
    verify_handover_code,
)


class OrderListCreateView(generics.ListCreateAPIView):
    """GET /api/v1/orders/ and POST /api/v1/orders/"""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]
    serializer_class = OrderSerializer

    def get_queryset(self):
        user = self.request.user
        role = self.request.query_params.get("role")
        qs = Order.objects.filter(college=user.college).select_related(
            "listing", "listing__category", "listing__seller", "buyer", "seller", "college"
        ).prefetch_related("listing__images")

        if role == "buyer":
            return qs.filter(buyer=user)
        elif role == "seller":
            return qs.filter(seller=user)
        return qs.filter(Q(buyer=user) | Q(seller=user))

    def create(self, request: Request, *args, **kwargs) -> Response:
        serializer = CreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        order = create_order(
            buyer=request.user,
            listing_id=serializer.validated_data["listing_id"],
        )
        return Response(
            OrderSerializer(order, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class OrderDetailView(generics.RetrieveAPIView):
    """GET /api/v1/orders/<id>/"""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]
    serializer_class = OrderSerializer

    def get_object(self) -> Order:
        order = get_object_or_404(
            Order.objects.select_related(
                "listing", "listing__category", "listing__seller", "buyer", "seller", "college"
            ).prefetch_related("listing__images"),
            id=self.kwargs["order_id"],
            college=self.request.user.college,
        )
        user = self.request.user
        if user.id not in (order.buyer_id, order.seller_id) and not user.is_staff:
            self.permission_denied(self.request, message="You do not have access to this order.")
        return order


class OrderDemoPayView(APIView):
    """POST /api/v1/orders/<id>/demo-pay/ — Demo payment gateway authorization."""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]

    def post(self, request: Request, order_id: int) -> Response:
        order = get_object_or_404(
            Order.objects.select_related("listing", "buyer", "seller"),
            id=order_id,
            college=request.user.college,
        )
        serializer = DemoPaySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        updated_order = process_demo_payment(
            user=request.user,
            order=order,
            payment_id=serializer.validated_data.get("payment_id"),
        )
        return Response(
            OrderSerializer(updated_order, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class OrderHandoverView(APIView):
    """POST /api/v1/orders/<id>/handover/ — Seller submits 6-digit handover code."""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]

    def post(self, request: Request, order_id: int) -> Response:
        order = get_object_or_404(
            Order.objects.select_related("listing", "buyer", "seller"),
            id=order_id,
            college=request.user.college,
        )
        serializer = HandoverCodeVerifySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        updated_order = verify_handover_code(
            seller=request.user,
            order=order,
            code=serializer.validated_data["code"],
        )
        return Response(
            OrderSerializer(updated_order, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class OrderDisputeView(APIView):
    """POST /api/v1/orders/<id>/dispute/ — Buyer raises dispute within 24 hours."""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]

    def post(self, request: Request, order_id: int) -> Response:
        order = get_object_or_404(
            Order.objects.select_related("listing", "buyer", "seller"),
            id=order_id,
            college=request.user.college,
        )
        serializer = DisputeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        updated_order = raise_order_dispute(
            buyer=request.user,
            order=order,
            reason=serializer.validated_data["reason"],
        )
        return Response(
            OrderSerializer(updated_order, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )


class OrderCancelView(APIView):
    """POST /api/v1/orders/<id>/cancel/ — Cancel order."""

    permission_classes = [permissions.IsAuthenticated, IsVerifiedStudent]

    def post(self, request: Request, order_id: int) -> Response:
        order = get_object_or_404(
            Order.objects.select_related("listing", "buyer", "seller"),
            id=order_id,
            college=request.user.college,
        )
        cancelled = cancel_order(user=request.user, order=order)
        return Response(
            OrderSerializer(cancelled, context={"request": request}).data,
            status=status.HTTP_200_OK,
        )
