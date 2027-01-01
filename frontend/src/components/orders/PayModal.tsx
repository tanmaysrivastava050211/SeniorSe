import { useState } from "react";
import { formatPaise } from "@/lib/money";
import { useDemoPayOrder } from "@/hooks/useOrders";

interface PayModalProps {
  orderId: number;
  listingTitle: string;
  amountPaise: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function PayModal({
  orderId,
  listingTitle,
  amountPaise,
  isOpen,
  onClose,
  onSuccess,
}: PayModalProps) {
  const [method, setMethod] = useState<"upi" | "card" | "netbanking">("upi");
  const payMutation = useDemoPayOrder(orderId);

  if (!isOpen) return null;

  const handlePay = () => {
    payMutation.mutate(undefined, {
      onSuccess: () => {
        onSuccess?.();
        onClose();
      },
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md rounded-2xl border border-sage-200 bg-white p-6 shadow-2xl dark:border-ink-800 dark:bg-ink-900">
        <div className="flex items-center justify-between border-b border-sage-100 pb-3 dark:border-ink-800">
          <div className="flex items-center gap-2">
            <img
              src="/logo.png"
              alt="SeniorSe"
              className="h-7 w-7 rounded-lg bg-white object-cover p-0.5 border border-sage-200"
            />
            <h3 className="font-display text-lg font-bold text-ink-900 dark:text-background">
              Demo Checkout
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-ink-500 hover:bg-sage-100 dark:hover:bg-ink-800"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="rounded-xl bg-sage-50 p-4 dark:bg-ink-800">
            <p className="text-xs font-medium text-ink-500 dark:text-background-300">
              Purchasing Campus Item
            </p>
            <p className="text-base font-semibold text-ink-900 dark:text-background">
              {listingTitle}
            </p>
            <div className="mt-3 flex items-baseline justify-between border-t border-sage-200 pt-2 dark:border-ink-700">
              <span className="text-xs text-ink-600 dark:text-background-300">
                Total Escrow Amount:
              </span>
              <span className="text-2xl font-black text-primary-600 dark:text-primary-300">
                {formatPaise(amountPaise)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-ink-600 dark:text-background-300">
              Select Demo Payment Method
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "upi", label: "UPI / QR" },
                  { id: "card", label: "Debit Card" },
                  { id: "netbanking", label: "NetBanking" },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`rounded-xl border p-2.5 text-xs font-semibold transition ${
                    method === m.id
                      ? "border-primary-500 bg-primary-50 text-primary-800 dark:bg-primary-950/40 dark:text-primary-200"
                      : "border-sage-200 hover:bg-sage-50 dark:border-ink-800 dark:hover:bg-ink-800"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-primary-200 bg-primary-50/50 p-3 text-xs text-primary-900 dark:border-primary-900/50 dark:bg-primary-950/30 dark:text-primary-200">
            <p className="font-semibold">🔒 SeniorSe Escrow Protection Guarantee</p>
            <p className="mt-1 text-[11px] leading-relaxed text-ink-600 dark:text-background-300">
              Your money is held in escrow and NOT transferred to the seller yet. After paying, you
              will receive a confidential 6-digit Handover Code. Only share this code when you
              physically receive and inspect the item on campus.
            </p>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={payMutation.isPending}
              className="flex-1 rounded-xl border border-sage-300 px-4 py-2.5 text-xs font-semibold text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handlePay}
              disabled={payMutation.isPending}
              className="flex-2 rounded-xl bg-accent-600 px-5 py-2.5 text-xs font-bold text-white shadow transition hover:bg-accent-700 disabled:opacity-50"
            >
              {payMutation.isPending ? "Simulating Payment..." : `Authorize ${formatPaise(amountPaise)}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
