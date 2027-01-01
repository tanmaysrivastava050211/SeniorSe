from decimal import Decimal

from django.db import transaction
from django.db.models import Avg
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.accounts.models import User
from apps.orders.models import Order
from apps.reviews.models import Review


def create_order_review(
    *, reviewer: User, order_id: int, rating: int, comment: str = ""
) -> Review:
    """Create a verified review after order completion and recompute trust_score."""
    with transaction.atomic():
        try:
            order = Order.objects.select_for_update().get(id=order_id)
        except Order.DoesNotExist:
            raise ValidationError("Order does not exist.") from None

        if order.status not in (Order.Status.COMPLETED, Order.Status.PAYOUT_RELEASED):
            raise ValidationError(
                f"Reviews can only be submitted after order completion (current: {order.status})."
            )

        if reviewer.id == order.buyer_id:
            reviewee = order.seller
        elif reviewer.id == order.seller_id:
            reviewee = order.buyer
        else:
            raise PermissionDenied("You were not a participant in this order.")

        if Review.objects.filter(order=order).exists():
            raise ValidationError("A review has already been submitted for this order.")

        review = Review.objects.create(
            order=order,
            reviewer=reviewer,
            reviewee=reviewee,
            rating=rating,
            comment=comment.strip(),
        )

        # Recalculate reviewee trust_score
        avg_rating = Review.objects.filter(reviewee=reviewee).aggregate(Avg("rating"))[
            "rating__avg"
        ]
        if avg_rating is not None:
            reviewee.trust_score = Decimal(f"{avg_rating:.1f}")
            reviewee.save(update_fields=["trust_score", "updated_at"])

        return review
