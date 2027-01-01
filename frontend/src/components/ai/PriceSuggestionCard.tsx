import { useState } from "react";
import { formatPaise } from "@/lib/money";
import { usePriceSuggestion } from "@/hooks/useAI";
import type { PriceSuggestion } from "@/types";

interface PriceSuggestionCardProps {
  categoryId?: number;
  originalPricePaise?: number;
  condition?: string;
  ageMonths?: number;
  onApplyPrice: (pricePaise: number) => void;
}

export function PriceSuggestionCard({
  categoryId,
  originalPricePaise,
  condition,
  ageMonths = 0,
  onApplyPrice,
}: PriceSuggestionCardProps) {
  const [suggestion, setSuggestion] = useState<PriceSuggestion | null>(null);
  const priceMutation = usePriceSuggestion();

  const canEstimate = Boolean(
    categoryId && originalPricePaise && originalPricePaise > 0 && condition
  );

  const handleEstimate = () => {
    if (!canEstimate || !categoryId || !originalPricePaise || !condition) return;

    priceMutation.mutate(
      {
        category_id: categoryId,
        original_price: originalPricePaise,
        condition,
        age_months: ageMonths,
      },
      {
        onSuccess: (data) => {
          setSuggestion(data);
        },
      }
    );
  };

  const parsedDepreciation = suggestion
    ? Math.round(parseFloat(suggestion.depreciation_rate) * 100)
    : 0;

  return (
    <div className="rounded-2xl border border-sage-200 bg-sage-50/50 p-4 dark:border-ink-800 dark:bg-ink-850">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary-600 text-[10px] font-black text-white">
            AI
          </span>
          <h4 className="text-xs font-bold uppercase tracking-wider text-ink-800 dark:text-background-100">
            Fair Campus Price Engine
          </h4>
        </div>
        <span className="text-[10px] text-ink-500">Zero Cost · Campus Formula</span>
      </div>

      <p className="mt-2 text-xs text-ink-600 dark:text-background-300">
        Calculates fair depreciation based on category wear rates, age in months, and physical
        condition to help your item sell within 48 hours.
      </p>

      {!suggestion ? (
        <div className="mt-3">
          <button
            type="button"
            disabled={!canEstimate || priceMutation.isPending}
            onClick={handleEstimate}
            className="w-full rounded-xl border border-primary-500 bg-white py-2 text-xs font-semibold text-primary-700 shadow-xs transition hover:bg-primary-50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-ink-900 dark:text-primary-300 dark:hover:bg-ink-800"
          >
            {priceMutation.isPending
              ? "Calculating fair price..."
              : canEstimate
              ? "✨ Calculate Fair Campus Price"
              : "Select Category, MRP & Condition to Calculate"}
          </button>
        </div>
      ) : (
        <div className="mt-3 space-y-3 rounded-xl border border-sage-200 bg-white p-3 dark:border-ink-700 dark:bg-ink-900">
          <div className="flex items-baseline justify-between">
            <span className="text-xs text-ink-500">Suggested Selling Price:</span>
            <span className="text-xl font-black text-primary-600 dark:text-primary-300">
              {formatPaise(suggestion.suggested)}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-ink-600 dark:text-background-300">
            <span>Fair Range:</span>
            <span className="font-semibold text-ink-800 dark:text-background-100">
              {formatPaise(suggestion.low)} — {formatPaise(suggestion.high)}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-ink-500">
            <span>Annual depreciation applied:</span>
            <span>{parsedDepreciation}% / yr</span>
          </div>

          {suggestion.explanation && (
            <p className="text-[11px] text-ink-500 italic">
              {suggestion.explanation}
            </p>
          )}

          <button
            type="button"
            onClick={() => onApplyPrice(suggestion.suggested)}
            className="w-full rounded-xl bg-accent-600 py-2 text-xs font-bold text-white transition hover:bg-accent-700"
          >
            Use {formatPaise(suggestion.suggested)}
          </button>
        </div>
      )}
    </div>
  );
}
