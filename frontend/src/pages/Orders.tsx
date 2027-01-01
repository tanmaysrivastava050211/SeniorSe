import { useState } from "react";
import { Link } from "react-router-dom";
import { useOrders } from "@/hooks/useOrders";
import { formatPaise } from "@/lib/money";
import { EmptyState } from "@/components/common/EmptyState";
import { PayModal } from "@/components/orders/PayModal";
import { HandoverVerifyModal } from "@/components/orders/HandoverVerifyModal";
import { DisputeModal } from "@/components/orders/DisputeModal";
import { ReviewModal } from "@/components/reviews/ReviewModal";
import type { Order, OrderStatus } from "@/types";

const STATUS_COLORS: Record<OrderStatus, string> = {
  created: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200",
  paid: "bg-blue-100 text-blue-800 dark:bg-blue-950/50 dark:text-blue-200",
  completed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200",
  payout_released: "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/50 dark:text-indigo-200",
  disputed: "bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-200",
  cancelled: "bg-gray-100 text-gray-700 dark:bg-ink-800 dark:text-gray-300",
  refunded: "bg-purple-100 text-purple-800 dark:bg-purple-950/50 dark:text-purple-200",
};

const STATUS_LABELS: Record<OrderStatus, string> = {
  created: "Awaiting Payment",
  paid: "Escrow Held · Ready for Handover",
  completed: "Completed",
  payout_released: "Payout Released",
  disputed: "Disputed · Under Review",
  cancelled: "Cancelled",
  refunded: "Refunded to Buyer",
};

export function Orders() {
  const [activeTab, setActiveTab] = useState<"buyer" | "seller">("buyer");
  const { data: orders, isLoading, isError, refetch } = useOrders(activeTab);

  // Modals state
  const [selectedOrderForPay, setSelectedOrderForPay] = useState<Order | null>(null);
  const [selectedOrderForHandover, setSelectedOrderForHandover] = useState<Order | null>(null);
  const [selectedOrderForDispute, setSelectedOrderForDispute] = useState<Order | null>(null);
  const [selectedOrderForReview, setSelectedOrderForReview] = useState<Order | null>(null);

  return (
    <section className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="font-display text-2xl font-black text-ink-900 dark:text-background">
          Campus Orders & Handover
        </h1>
        <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
          Track in-app purchases, escrow deposits, and 6-digit physical handover codes.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-sage-200 dark:border-ink-800">
        <button
          type="button"
          onClick={() => setActiveTab("buyer")}
          className={`flex-1 border-b-2 py-3 text-center text-sm font-bold transition sm:flex-initial sm:px-8 ${
            activeTab === "buyer"
              ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-300"
              : "border-transparent text-ink-500 hover:text-ink-800 dark:hover:text-background"
          }`}
        >
          My Purchases (Buyer)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("seller")}
          className={`flex-1 border-b-2 py-3 text-center text-sm font-bold transition sm:flex-initial sm:px-8 ${
            activeTab === "seller"
              ? "border-primary-600 text-primary-600 dark:border-primary-400 dark:text-primary-300"
              : "border-transparent text-ink-500 hover:text-ink-800 dark:hover:text-background"
          }`}
        >
          My Sales (Seller)
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-sage-200 bg-sage-100/50 dark:border-ink-800 dark:bg-ink-800"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center dark:border-red-900/50 dark:bg-red-950/30">
          <p className="text-sm font-semibold text-red-800 dark:text-red-200">
            Failed to load orders.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-xl bg-red-600 px-4 py-2 text-xs font-bold text-white hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      ) : !orders || orders.length === 0 ? (
        <div className="space-y-4">
          <EmptyState
            title={activeTab === "buyer" ? "No purchases yet" : "No sales orders yet"}
            description={
              activeTab === "buyer"
                ? "Browse campus listings and buy items with SeniorSe escrow protection."
                : "List items for sale to receive student orders here."
            }
          />
          <div className="text-center">
            <Link
              to={activeTab === "buyer" ? "/browse" : "/sell"}
              className="inline-block rounded-xl bg-primary-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-primary-700"
            >
              {activeTab === "buyer" ? "Browse Listings" : "Create a Listing"}
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const isBuyer = activeTab === "buyer";
            const thumbnail =
              order.listing.cover_image ||
              (order.listing.images && order.listing.images[0]
                ? order.listing.images[0].image
                : undefined);

            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-2xl border border-sage-200 bg-white p-5 shadow-xs transition hover:shadow-md dark:border-ink-800 dark:bg-ink-900"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  {/* Item Info */}
                  <div className="flex items-center gap-4">
                    {thumbnail ? (
                      <img
                        src={thumbnail}
                        alt={order.listing.title}
                        className="h-16 w-16 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-sage-100 text-xs font-bold text-ink-500 dark:bg-ink-800">
                        No photo
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            STATUS_COLORS[order.status]
                          }`}
                        >
                          {STATUS_LABELS[order.status]}
                        </span>
                        <span className="text-[11px] text-ink-500">
                          Order #{order.id} · {new Date(order.created_at).toLocaleDateString()}
                        </span>
                      </div>
                      <Link
                        to={`/orders/${order.id}`}
                        className="mt-1 block font-display text-base font-bold text-ink-900 hover:text-primary-600 dark:text-background dark:hover:text-primary-300"
                      >
                        {order.listing.title}
                      </Link>
                      <div className="mt-1 flex items-baseline gap-2">
                        <span className="text-sm font-black text-primary-600 dark:text-primary-300">
                          {formatPaise(order.amount)}
                        </span>
                        {!isBuyer && (
                          <span className="text-[11px] text-ink-500">
                            (Payout: {formatPaise(order.seller_payout)})
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Actions Column */}
                  <div className="flex flex-wrap items-center gap-2 pt-2 sm:pt-0">
                    {/* Buyer: Pay Now if created (awaiting payment) */}
                    {isBuyer && order.status === "created" && (
                      <button
                        type="button"
                        onClick={() => setSelectedOrderForPay(order)}
                        className="rounded-xl bg-accent-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-accent-700"
                      >
                        Authorize Payment
                      </button>
                    )}

                    {/* Buyer: Show Code if Paid */}
                    {isBuyer && order.status === "paid" && order.handover_code && (
                      <div className="flex items-center gap-2 rounded-xl bg-primary-50 px-3 py-1.5 dark:bg-primary-950/40">
                        <span className="text-[11px] font-semibold text-primary-800 dark:text-primary-200">
                          Handover Code:
                        </span>
                        <span className="font-mono text-sm font-black tracking-widest text-primary-700 dark:text-primary-300">
                          {order.handover_code}
                        </span>
                      </div>
                    )}

                    {/* Seller: Verify Code if Paid */}
                    {!isBuyer && order.status === "paid" && (
                      <button
                        type="button"
                        onClick={() => setSelectedOrderForHandover(order)}
                        className="rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-primary-700"
                      >
                        Verify Buyer Code
                      </button>
                    )}

                    {/* Buyer: Review if completed */}
                    {isBuyer && order.status === "completed" && (
                      <button
                        type="button"
                        onClick={() => setSelectedOrderForReview(order)}
                        className="rounded-xl border border-amber-400 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200"
                      >
                        ★ Rate Seller
                      </button>
                    )}

                    {/* Buyer: Dispute option if paid */}
                    {isBuyer && order.status === "paid" && (
                      <button
                        type="button"
                        onClick={() => setSelectedOrderForDispute(order)}
                        className="rounded-xl border border-sage-300 px-3 py-1.5 text-xs font-medium text-ink-600 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
                      >
                        Report Issue
                      </button>
                    )}

                    {/* Detail Link */}
                    <Link
                      to={`/orders/${order.id}`}
                      className="rounded-xl border border-sage-200 px-3.5 py-1.5 text-xs font-bold text-ink-700 hover:bg-sage-50 dark:border-ink-700 dark:text-background dark:hover:bg-ink-800"
                    >
                      View Timeline →
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pay Modal */}
      {selectedOrderForPay && (
        <PayModal
          orderId={selectedOrderForPay.id}
          listingTitle={selectedOrderForPay.listing.title}
          amountPaise={selectedOrderForPay.amount}
          isOpen={Boolean(selectedOrderForPay)}
          onClose={() => setSelectedOrderForPay(null)}
          onSuccess={() => refetch()}
        />
      )}

      {/* Handover Verify Modal */}
      {selectedOrderForHandover && (
        <HandoverVerifyModal
          orderId={selectedOrderForHandover.id}
          attemptsCount={selectedOrderForHandover.handover_code_attempts}
          isOpen={Boolean(selectedOrderForHandover)}
          onClose={() => setSelectedOrderForHandover(null)}
          onSuccess={() => refetch()}
        />
      )}

      {/* Dispute Modal */}
      {selectedOrderForDispute && (
        <DisputeModal
          orderId={selectedOrderForDispute.id}
          isOpen={Boolean(selectedOrderForDispute)}
          onClose={() => setSelectedOrderForDispute(null)}
          onSuccess={() => refetch()}
        />
      )}

      {/* Review Modal */}
      {selectedOrderForReview && (
        <ReviewModal
          orderId={selectedOrderForReview.id}
          sellerName={selectedOrderForReview.seller.full_name}
          isOpen={Boolean(selectedOrderForReview)}
          onClose={() => setSelectedOrderForReview(null)}
          onSuccess={() => refetch()}
        />
      )}
    </section>
  );
}
