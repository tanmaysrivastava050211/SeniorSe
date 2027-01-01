from django.urls import path

from apps.orders.views import (
    OrderCancelView,
    OrderDemoPayView,
    OrderDetailView,
    OrderDisputeView,
    OrderHandoverView,
    OrderListCreateView,
)

urlpatterns = [
    path("orders/", OrderListCreateView.as_view(), name="order-list-create"),
    path("orders/<int:order_id>/", OrderDetailView.as_view(), name="order-detail"),
    path("orders/<int:order_id>/demo-pay/", OrderDemoPayView.as_view(), name="order-demo-pay"),
    path("orders/<int:order_id>/handover/", OrderHandoverView.as_view(), name="order-handover"),
    path("orders/<int:order_id>/dispute/", OrderDisputeView.as_view(), name="order-dispute"),
    path("orders/<int:order_id>/cancel/", OrderCancelView.as_view(), name="order-cancel"),
]
