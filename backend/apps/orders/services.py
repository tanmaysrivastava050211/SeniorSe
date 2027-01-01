import hashlib
import secrets

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.accounts.models import User
from apps.listings.models import Listing
from apps.orders.models import Order
from apps.orders.state_machine import transition_order_status


def hash_handover_code(code: str) -> str:
    """Generate SHA-256 digest of 6-digit handover code."""
    return hashlib.sha256(code.strip().encode("utf-8")).hexdigest()


def create_order(*, buyer: User, listing_id: int) -> Order:
    """Create a campus escrow order.

    Locks listing row using select_for_update() to prevent race conditions.
    """
    if not buyer.is_email_verified or not buyer.college:
        raise PermissionDenied("Only verified college students can purchase items.")

    with transaction.atomic():
        try:
            listing = (
                Listing.objects.select_for_update()
                .select_related("seller", "college")
                .get(id=listing_id)
            )
        except Listing.DoesNotExist:
            raise ValidationError("Listing does not exist.") from None

        if listing.status != Listing.Status.ACTIVE:
            raise ValidationError(
                f"Listing is not available for purchase (status: {listing.status})."
            )

        if listing.seller_id == buyer.id:
            raise ValidationError("You cannot purchase your own campus listing.")

        if listing.college_id != buyer.college_id:
            raise ValidationError(
                "Cross-college purchases are prohibited. "
                "You can only purchase from your own campus."
            )

        # Generate 6-digit secure handover code
        plain_code = f"{secrets.randbelow(900000) + 100000}"
        code_hash = hash_handover_code(plain_code)

        # Calculate platform commission in paise (default 5%)
        commission_percent = getattr(settings, "COMMISSION_PERCENT", 5)
        commission_amount = int((listing.price * commission_percent) // 100)
        seller_payout = listing.price - commission_amount

        order = Order.objects.create(
            listing=listing,
            buyer=buyer,
            seller=listing.seller,
            college=buyer.college,
            amount=listing.price,
            commission_amount=commission_amount,
            seller_payout=seller_payout,
            status=Order.Status.CREATED,
            handover_code_hash=code_hash,
            buyer_handover_code=plain_code,
            handover_code_attempts=0,
        )

        listing.status = Listing.Status.RESERVED
        listing.save(update_fields=["status", "updated_at"])

        return order


def process_demo_payment(*, user: User, order: Order, payment_id: str | None = None) -> Order:
    """Simulate successful payment authorization through the demo payment gateway."""
    if user.id != order.buyer_id:
        raise PermissionDenied("Only the buyer can make payment for this order.")

    with transaction.atomic():
        order.refresh_from_db()
        transition_order_status(order, Order.Status.PAID)
        order.demo_payment_id = payment_id or f"demo_pay_{secrets.token_hex(8)}"
        order.paid_at = timezone.now()
        order.save(update_fields=["status", "demo_payment_id", "paid_at", "updated_at"])
        return order


def verify_handover_code(*, seller: User, order: Order, code: str) -> Order:
    """Seller enters the buyer's 6-digit code at physical item handover.

    Limits failed attempts to 5 before locking to protect both students.
    """
    if seller.id != order.seller_id:
        raise PermissionDenied("Only the seller can verify the buyer's handover code.")

    order.refresh_from_db()
    if order.status != Order.Status.PAID:
        raise ValidationError(
            f"Handover code can only be submitted for paid orders (current: {order.status})."
        )

    if order.handover_code_attempts >= 5:
        raise ValidationError(
            "Maximum 5 handover code attempts reached. Please contact campus admin."
        )

    input_hash = hash_handover_code(code)
    if input_hash != order.handover_code_hash:
        order.handover_code_attempts += 1
        order.save(update_fields=["handover_code_attempts", "updated_at"])
        remaining = 5 - order.handover_code_attempts
        raise ValidationError(
            f"Incorrect handover code. {remaining} attempt(s) remaining."
        )

    with transaction.atomic():
        transition_order_status(order, Order.Status.COMPLETED)
        now = timezone.now()
        order.handed_over_at = now
        order.completed_at = now
        order.save(
            update_fields=[
                "status",
                "handed_over_at",
                "completed_at",
                "updated_at",
            ]
        )

        listing = order.listing
        listing.status = Listing.Status.SOLD
        listing.sold_at = now
        listing.save(update_fields=["status", "sold_at", "updated_at"])

        return order


def raise_order_dispute(*, buyer: User, order: Order, reason: str) -> Order:
    """Buyer raises a dispute within the 24-hour completion window."""
    if buyer.id != order.buyer_id:
        raise PermissionDenied("Only the buyer can raise a dispute on this order.")

    with transaction.atomic():
        order.refresh_from_db()
        if order.status != Order.Status.COMPLETED:
            raise ValidationError(
                f"Disputes can only be raised after handover completion (current: {order.status})."
            )

        transition_order_status(order, Order.Status.DISPUTED)
        order.dispute_reason = reason.strip()
        order.save(update_fields=["status", "dispute_reason", "updated_at"])
        return order


def cancel_order(*, user: User, order: Order) -> Order:
    """Cancel order before payment and release listing back to active."""
    if user.id not in (order.buyer_id, order.seller_id) and not user.is_staff:
        raise PermissionDenied("You do not have permission to cancel this order.")

    with transaction.atomic():
        order.refresh_from_db()
        transition_order_status(order, Order.Status.CANCELLED)
        order.cancelled_at = timezone.now()
        order.save(update_fields=["status", "cancelled_at", "updated_at"])

        listing = order.listing
        if listing.status == Listing.Status.RESERVED:
            listing.status = Listing.Status.ACTIVE
            listing.save(update_fields=["status", "updated_at"])

        return order


def release_order_payout(*, order: Order) -> Order:
    """Release escrow payout to seller once dispute window ends."""
    with transaction.atomic():
        order.refresh_from_db()
        transition_order_status(order, Order.Status.PAYOUT_RELEASED)
        order.save(update_fields=["status", "updated_at"])
        return order
