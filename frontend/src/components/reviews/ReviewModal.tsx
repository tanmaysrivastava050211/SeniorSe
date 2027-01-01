import { useState, type FormEvent } from "react";
import { useCreateReview } from "@/hooks/useReviews";

interface ReviewModalProps {
  orderId: number;
  sellerName?: string;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function ReviewModal({
  orderId,
  sellerName = "Seller",
  isOpen,
  onClose,
  onSuccess,
}: ReviewModalProps) {
  const [rating, setRating] = useState<number>(5);
  const [comment, setComment] = useState("");
  const reviewMutation = useCreateReview(orderId);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    reviewMutation.mutate(
      { rating, comment: comment.trim() || undefined },
      {
        onSuccess: () => {
          onSuccess?.();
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
      <div className="w-full max-w-sm rounded-2xl border border-sage-200 bg-white p-6 shadow-2xl dark:border-ink-800 dark:bg-ink-900">
        <div className="flex items-center justify-between border-b border-sage-100 pb-3 dark:border-ink-800">
          <h3 className="font-display text-base font-bold text-ink-900 dark:text-background">
            Rate Handover Experience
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
            How was your exchange with {sellerName}? Honest ratings help keep SeniorSe trustworthy.
          </p>

          <div className="flex justify-center gap-2 py-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                aria-label={`Rate ${star} stars`}
                className={`text-2xl transition hover:scale-110 ${
                  star <= rating ? "text-amber-500" : "text-sage-300 dark:text-ink-700"
                }`}
              >
                ★
              </button>
            ))}
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
              Feedback (Optional)
            </label>
            <textarea
              rows={3}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Was the item in good condition? Was the exchange smooth?"
              className="w-full rounded-xl border border-sage-300 p-3 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            />
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={reviewMutation.isPending}
              className="flex-1 rounded-xl border border-sage-300 px-4 py-2.5 text-xs font-semibold text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={reviewMutation.isPending}
              className="flex-2 rounded-xl bg-primary-600 px-5 py-2.5 text-xs font-bold text-white shadow transition hover:bg-primary-700 disabled:opacity-50"
            >
              {reviewMutation.isPending ? "Submitting..." : "Submit Review"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
