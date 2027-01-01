import { useState, type FormEvent } from "react";
import { useCreateReport } from "@/hooks/useModeration";

interface ReportModalProps {
  targetType: "listing" | "user";
  targetId: number;
  targetTitle?: string;
  isOpen: boolean;
  onClose: () => void;
}

const REPORT_REASONS = [
  "Inappropriate or offensive content",
  "Prohibited campus item (alcohol, drugs, contraband)",
  "Suspected counterfeit or scam listing",
  "Off-platform contact or meetup solicitation",
  "Duplicate or spam listing",
  "Other rule violation",
];

export function ReportModal({
  targetType,
  targetId,
  targetTitle,
  isOpen,
  onClose,
}: ReportModalProps) {
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState("");
  const createReportMutation = useCreateReport();

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    createReportMutation.mutate(
      {
        targetType,
        targetId,
        reason,
        details: details.trim() || undefined,
      },
      {
        onSuccess: () => {
          onClose();
        },
      }
    );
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
            Report {targetType === "listing" ? "Listing" : "Member"}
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
            {targetTitle ? (
              <>Reporting <strong className="text-ink-900 dark:text-background">{targetTitle}</strong>.</>
            ) : (
              "Reports are confidential and reviewed directly by verified campus moderators."
            )}
          </p>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
              Select Violation Reason
            </label>
            <select
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-xl border border-sage-300 bg-white px-3 py-2.5 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            >
              {REPORT_REASONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
              Additional Details (Optional)
            </label>
            <textarea
              rows={3}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Provide any additional context for college moderators..."
              className="w-full rounded-xl border border-sage-300 p-3 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={createReportMutation.isPending}
              className="flex-1 rounded-xl border border-sage-300 px-4 py-2.5 text-xs font-semibold text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createReportMutation.isPending}
              className="flex-2 rounded-xl bg-accent-600 px-5 py-2.5 text-xs font-bold text-white shadow transition hover:bg-accent-700 disabled:opacity-50"
            >
              {createReportMutation.isPending ? "Submitting..." : "Send Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
