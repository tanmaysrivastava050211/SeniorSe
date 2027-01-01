import { CheckCircle2, Clock, AlertCircle } from "lucide-react";
import type { OrderStatus } from "../../types";

interface OrderTimelineProps {
  status: OrderStatus;
  paidAt: string | null;
  completedAt: string | null;
}

export function OrderTimeline({ status, paidAt, completedAt }: OrderTimelineProps) {
  const steps = [
    {
      title: "Order Placed",
      desc: "Listing reserved on campus",
      isDone: true,
      isActive: status === "created",
    },
    {
      title: "Payment Held in Escrow",
      desc: paidAt ? `Paid on ${new Date(paidAt).toLocaleDateString()}` : "Awaiting student payment",
      isDone: ["paid", "completed", "payout_released"].includes(status),
      isActive: status === "paid",
    },
    {
      title: "Physical Handover Verified",
      desc: completedAt
        ? `Verified on ${new Date(completedAt).toLocaleDateString()}`
        : "Share 6-digit code with seller",
      isDone: ["completed", "payout_released"].includes(status),
      isActive: status === "completed",
    },
    {
      title: "Escrow Released to Senior",
      desc: status === "payout_released" ? "Payout released" : "24h buyer protection window",
      isDone: status === "payout_released",
      isActive: status === "payout_released",
    },
  ];

  const isDisputed = status === "disputed";
  const isCancelled = status === "cancelled";
  const isRefunded = status === "refunded";

  return (
    <div className="rounded-2xl border border-sage-200 bg-white p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900">
      <h3 className="font-display text-sm font-bold text-ink dark:text-background">
        Escrow Order Timeline
      </h3>

      {(isDisputed || isCancelled || isRefunded) && (
        <div className="mt-3 flex items-center gap-2 rounded-xl bg-accent-50 p-3 text-xs font-semibold text-accent dark:bg-accent-900/30 dark:text-accent-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>
            {isDisputed && "Order currently in Dispute. Under review by campus moderation team."}
            {isCancelled && "Order has been cancelled. Item has returned to active listings."}
            {isRefunded && "Order refunded to the buyer."}
          </span>
        </div>
      )}

      <div className="mt-5 space-y-4">
        {steps.map((step, idx) => (
          <div key={idx} className="flex items-start gap-3">
            <div className="mt-0.5 shrink-0">
              {step.isDone ? (
                <CheckCircle2 className="h-5 w-5 text-primary" />
              ) : step.isActive ? (
                <Clock className="h-5 w-5 text-accent animate-pulse" />
              ) : (
                <div className="h-5 w-5 rounded-full border-2 border-sage-300 dark:border-ink-700" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p
                className={`text-xs font-bold ${
                  step.isDone || step.isActive
                    ? "text-ink dark:text-background"
                    : "text-ink-400 dark:text-sage-400"
                }`}
              >
                {step.title}
              </p>
              <p className="text-[11px] text-ink-500 dark:text-sage-300">{step.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
