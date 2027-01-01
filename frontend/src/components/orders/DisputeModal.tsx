import { useState, type FormEvent } from "react";
import { useRaiseDispute } from "@/hooks/useOrders";

interface DisputeModalProps {
  orderId: number;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const COMMON_REASONS = [
  "Item condition severely differs from listing",
  "Seller did not appear for handover exchange",
  "Item is defective, broken, or inoperative",
  "Wrong or incomplete item received",
  "Other issue needing campus moderator intervention",
];

export function DisputeModal({
  orderId,
  isOpen,
  onClose,
  onSuccess,
}: DisputeModalProps) {
  const [selectedReason, setSelectedReason] = useState(COMMON_REASONS[0]);
  const [additionalNotes, setAdditionalNotes] = useState("");
  const disputeMutation = useRaiseDispute(orderId);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const finalReason = additionalNotes.trim()
      ? `${selectedReason} — Notes: ${additionalNotes.trim()}`
      : selectedReason;

    disputeMutation.mutate(finalReason, {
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
          <h3 className="font-display text-base font-bold text-accent-700 dark:text-accent-400">
            Raise Escrow Dispute
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1 text-ink-500 hover:bg-sage-100 dark:hover:bg-ink-800"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <p className="text-xs text-ink-600 dark:text-background-300">
            Disputing will freeze the escrow payout until senior campus moderators examine the
            details and issue a refund or resolution.
          </p>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
              Primary Reason
            </label>
            <select
              value={selectedReason}
              onChange={(e) => setSelectedReason(e.target.value)}
              className="w-full rounded-xl border border-sage-300 bg-white px-3 py-2.5 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            >
              {COMMON_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
              Specific Details (Optional)
            </label>
            <textarea
              rows={3}
              value={additionalNotes}
              onChange={(e) => setAdditionalNotes(e.target.value)}
              placeholder="Explain clearly what happened so college moderators can assist..."
              className="w-full rounded-xl border border-sage-300 p-3 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={disputeMutation.isPending}
              className="flex-1 rounded-xl border border-sage-300 px-4 py-2.5 text-xs font-semibold text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={disputeMutation.isPending}
              className="flex-2 rounded-xl bg-accent-600 px-5 py-2.5 text-xs font-bold text-white shadow transition hover:bg-accent-700 disabled:opacity-50"
            >
              {disputeMutation.isPending ? "Submitting..." : "Submit Dispute"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
