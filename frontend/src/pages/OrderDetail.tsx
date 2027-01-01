import { useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useOrderDetail, useCancelOrder } from "@/hooks/useOrders";
import { useAuthStore } from "@/store/authStore";
import { formatPaise } from "@/lib/money";
import { OrderTimeline } from "@/components/orders/OrderTimeline";
import { HandoverCodeCard } from "@/components/orders/HandoverCodeCard";
import { PayModal } from "@/components/orders/PayModal";
import { HandoverVerifyModal } from "@/components/orders/HandoverVerifyModal";
import { DisputeModal } from "@/components/orders/DisputeModal";
import { ReviewModal } from "@/components/reviews/ReviewModal";
import { ReportModal } from "@/components/moderation/ReportModal";

export function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const user = useAuthStore((s) => s.user);

  const { data: order, isLoading, isError, refetch } = useOrderDetail(orderId);
  const cancelMutation = useCancelOrder(orderId);

  // Modals
  const [showPayModal, setShowPayModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showDisputeModal, setShowDisputeModal] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-40 animate-pulse rounded-lg bg-sage-200 dark:bg-ink-800" />
        <div className="h-64 animate-pulse rounded-2xl bg-sage-100 dark:bg-ink-800" />
      </div>
    );
  }

  if (isError || !order) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-950/30">
        <p className="text-sm font-semibold text-red-800 dark:text-red-200">
          Order not found or access denied.
        </p>
        <Link
          to="/orders"
          className="mt-3 inline-block rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
        >
          Back to Orders
        </Link>
      </div>
    );
  }

  const isBuyer = user?.id === order.buyer.id;
  const isSeller = user?.id === order.seller.id;
  const canCancel = order.status === "created" && (isBuyer || isSeller);

  const handleCancel = () => {
    if (confirm("Are you sure you want to cancel this order? The listing will become active again.")) {
      cancelMutation.mutate(undefined, {
        onSuccess: () => refetch(),
      });
    }
  };

  const thumbnail =
    order.listing.cover_image ||
    (order.listing.images && order.listing.images[0]
      ? order.listing.images[0].image
      : undefined);

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Navigation */}
      <div className="flex items-center justify-between">
        <Link
          to="/orders"
          className="text-xs font-semibold text-primary-600 hover:underline dark:text-primary-300"
        >
          ← Back to Orders
        </Link>
        <span className="text-xs text-ink-500">Order ID #{order.id}</span>
      </div>

      {/* Main Order Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Timeline & Financial Breakdown */}
        <div className="space-y-6 lg:col-span-7">
          {/* Order Header Card */}
          <div className="overflow-hidden rounded-2xl border border-sage-200 bg-white p-5 shadow-xs dark:border-ink-800 dark:bg-ink-900">
            <div className="flex gap-4">
              {thumbnail ? (
                <img
                  src={thumbnail}
                  alt={order.listing.title}
                  className="h-20 w-20 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-xs font-bold text-ink-500 dark:bg-ink-800">
                  No image
                </div>
              )}
              <div className="flex-1">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                  Campus Marketplace Order
                </span>
                <h2 className="mt-0.5 font-display text-lg font-bold text-ink-900 dark:text-background">
                  {order.listing.title}
                </h2>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-xl font-black text-primary-600 dark:text-primary-300">
                    {formatPaise(order.amount)}
                  </span>
                  <span className="text-xs text-ink-500">
                    (Your role: <strong className="text-ink-800 dark:text-background">{isBuyer ? "Buyer" : "Seller"}</strong>)
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <OrderTimeline
            status={order.status}
            paidAt={order.paid_at}
            completedAt={order.completed_at}
          />

          {/* Escrow & Payment Breakdown */}
          <div className="rounded-2xl border border-sage-200 bg-white p-5 shadow-xs dark:border-ink-800 dark:bg-ink-900">
            <h3 className="font-display text-sm font-bold text-ink-900 dark:text-background">
              Payment & Escrow Summary
            </h3>
            <dl className="mt-3 divide-y divide-sage-100 text-xs dark:divide-ink-800">
              <div className="flex justify-between py-2 text-ink-600 dark:text-background-300">
                <dt>Item Listing Price</dt>
                <dd className="font-semibold text-ink-900 dark:text-background">
                  {formatPaise(order.amount)}
                </dd>
              </div>
              <div className="flex justify-between py-2 text-ink-600 dark:text-background-300">
                <dt>Campus Commission (5%)</dt>
                <dd className="font-semibold text-ink-900 dark:text-background">
                  {formatPaise(order.commission_amount)}
                </dd>
              </div>
              <div className="flex justify-between py-2 text-ink-600 dark:text-background-300">
                <dt>Seller Payout Amount</dt>
                <dd className="font-bold text-primary-600 dark:text-primary-300">
                  {formatPaise(order.seller_payout)}
                </dd>
              </div>
              {order.demo_payment_id && (
                <div className="flex justify-between py-2 text-ink-600 dark:text-background-300">
                  <dt>Demo Payment Reference</dt>
                  <dd className="font-mono text-ink-900 dark:text-background">
                    {order.demo_payment_id}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Right Column: Actions & Handover Card */}
        <div className="space-y-6 lg:col-span-5">
          {/* Buyer Handover Code Card */}
          {isBuyer && order.status === "paid" && (
            <HandoverCodeCard code={order.handover_code} status={order.status} />
          )}

          {/* Action Box based on Status and Role */}
          <div className="rounded-2xl border border-sage-200 bg-white p-5 shadow-xs dark:border-ink-800 dark:bg-ink-900">
            <h3 className="font-display text-sm font-bold text-ink-900 dark:text-background">
              Next Action
            </h3>

            {/* Buyer: Pending Payment */}
            {isBuyer && order.status === "created" && (
              <div className="mt-3 space-y-3">
                <p className="text-xs text-ink-600 dark:text-background-300">
                  Deposit escrow funds so the seller reserves the item for you.
                </p>
                <button
                  type="button"
                  onClick={() => setShowPayModal(true)}
                  className="w-full rounded-xl bg-accent-600 py-3 text-xs font-bold text-white shadow transition hover:bg-accent-700"
                >
                  Authorize Payment ({formatPaise(order.amount)})
                </button>
              </div>
            )}

            {/* Seller: Paid & Ready for handover */}
            {isSeller && order.status === "paid" && (
              <div className="mt-3 space-y-3">
                <p className="text-xs text-ink-600 dark:text-background-300">
                  The buyer has paid into SeniorSe escrow. Once you meet on campus, ask for their
                  6-digit code and verify it below to complete the sale.
                </p>
                <button
                  type="button"
                  onClick={() => setShowVerifyModal(true)}
                  className="w-full rounded-xl bg-primary-600 py-3 text-xs font-bold text-white shadow transition hover:bg-primary-700"
                >
                  Enter Buyer Handover Code
                </button>
              </div>
            )}

            {/* Buyer: Paid & Ready for handover */}
            {isBuyer && order.status === "paid" && (
              <div className="mt-3 space-y-3">
                <p className="text-xs text-ink-600 dark:text-background-300">
                  Your payment is locked safely in escrow. Show the 6-digit code to the seller only
                  when physically inspecting the item.
                </p>
                <button
                  type="button"
                  onClick={() => setShowDisputeModal(true)}
                  className="w-full rounded-xl border border-accent-300 py-2.5 text-xs font-semibold text-accent-700 hover:bg-accent-50 dark:border-accent-800 dark:text-accent-300 dark:hover:bg-accent-950/40"
                >
                  Issue with order? Open Dispute
                </button>
              </div>
            )}

            {/* Completed Order */}
            {order.status === "completed" && (
              <div className="mt-3 space-y-3">
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  ✓ Handover completed and item delivered!
                </p>
                {isBuyer && (
                  <button
                    type="button"
                    onClick={() => setShowReviewModal(true)}
                    className="w-full rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-white shadow transition hover:bg-amber-600"
                  >
                    ★ Leave Seller Review
                  </button>
                )}
              </div>
            )}

            {/* Disputed Order */}
            {order.status === "disputed" && (
              <div className="mt-3 space-y-2 rounded-xl bg-red-50 p-3 text-xs text-red-800 dark:bg-red-950/30 dark:text-red-200">
                <p className="font-semibold">Order Under Dispute Review</p>
                <p className="text-[11px] leading-relaxed">
                  Escrow release is paused. Campus moderators are reviewing the dispute.
                </p>
                {order.dispute_reason && (
                  <p className="mt-1 border-t border-red-200 pt-1 text-[11px] italic dark:border-red-800">
                    "{order.dispute_reason}"
                  </p>
                )}
              </div>
            )}

            {/* Cancel Button */}
            {canCancel && (
              <div className="mt-4 border-t border-sage-100 pt-3 dark:border-ink-800">
                <button
                  type="button"
                  disabled={cancelMutation.isPending}
                  onClick={handleCancel}
                  className="w-full rounded-xl border border-sage-300 py-2 text-xs font-medium text-ink-600 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
                >
                  {cancelMutation.isPending ? "Cancelling..." : "Cancel Order"}
                </button>
              </div>
            )}
          </div>

          {/* Safety & Report Button */}
          <div className="rounded-2xl border border-sage-200 bg-sage-50/50 p-4 text-xs text-ink-600 dark:border-ink-800 dark:bg-ink-850 dark:text-background-300">
            <p className="font-semibold text-primary-700 dark:text-primary-300">
              Campus Privacy Protected
            </p>
            <p className="mt-1 text-[11px]">
              Personal phone numbers and email addresses are never shared. Transactions happen
              safely inside SeniorSe.
            </p>
            <div className="mt-3 border-t border-sage-200 pt-2 dark:border-ink-800">
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="text-[11px] font-semibold text-accent-600 hover:underline"
              >
                Flag or Report this Transaction →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <PayModal
        orderId={order.id}
        listingTitle={order.listing.title}
        amountPaise={order.amount}
        isOpen={showPayModal}
        onClose={() => setShowPayModal(false)}
        onSuccess={() => refetch()}
      />

      <HandoverVerifyModal
        orderId={order.id}
        attemptsCount={order.handover_code_attempts}
        isOpen={showVerifyModal}
        onClose={() => setShowVerifyModal(false)}
        onSuccess={() => refetch()}
      />

      <DisputeModal
        orderId={order.id}
        isOpen={showDisputeModal}
        onClose={() => setShowDisputeModal(false)}
        onSuccess={() => refetch()}
      />

      <ReviewModal
        orderId={order.id}
        sellerName={order.seller.full_name}
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        onSuccess={() => refetch()}
      />

      <ReportModal
        targetType="listing"
        targetId={order.listing.id}
        targetTitle={order.listing.title}
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
      />
    </div>
  );
}
