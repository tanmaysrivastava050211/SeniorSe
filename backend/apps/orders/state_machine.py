
from rest_framework.exceptions import ValidationError

from apps.orders.models import Order

ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    Order.Status.CREATED: {Order.Status.PAID, Order.Status.CANCELLED},
    Order.Status.PAID: {
        Order.Status.COMPLETED,
        Order.Status.REFUNDED,
        Order.Status.CANCELLED,
    },
    Order.Status.COMPLETED: {
        Order.Status.PAYOUT_RELEASED,
        Order.Status.DISPUTED,
    },
    Order.Status.DISPUTED: {
        Order.Status.REFUNDED,
        Order.Status.PAYOUT_RELEASED,
    },
    Order.Status.PAYOUT_RELEASED: set(),
    Order.Status.REFUNDED: set(),
    Order.Status.CANCELLED: set(),
}


def transition_order_status(order: Order, new_status: str) -> None:
    """Enforce valid order state machine transitions."""
    if new_status == order.status:
        return

    allowed = ALLOWED_TRANSITIONS.get(order.status, set())
    if new_status not in allowed:
        raise ValidationError(
            f"Invalid order status transition from '{order.status}' to '{new_status}'."
        )

    order.status = new_status
