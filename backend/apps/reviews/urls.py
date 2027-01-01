from django.urls import path

from apps.reviews.views import OrderReviewView, UserReviewsListView

urlpatterns = [
    path("orders/<int:order_id>/review/", OrderReviewView.as_view(), name="order-review"),
    path("users/<int:user_id>/reviews/", UserReviewsListView.as_view(), name="user-reviews"),
]
