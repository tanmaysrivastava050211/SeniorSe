# CampKart Payment & Handover Flow

> Detailed implementation will be added in Phase 5.

## Summary
1. Buyer initiates order (`created`), reserving the listing.
2. Buyer pays via Razorpay Checkout; signature/webhook verification transitions order to `paid` and holds funds.
3. Buyer receives a 6-digit handover code (only the hash is stored in the database).
4. Seller enters the buyer's handover code upon physical inspection/handover -> order becomes `completed` and listing becomes `sold`.
5. After the 24-hour dispute window expires without dispute, `seller_payout = amount - commission_amount` is released (`payout_released`).
