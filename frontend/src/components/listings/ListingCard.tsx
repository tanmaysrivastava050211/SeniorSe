import { Link } from "react-router-dom";
import { formatPaise } from "../../lib/money";
import type { ListingCard as ListingCardType, ListingCondition } from "../../types";

const CONDITION_LABELS: Record<ListingCondition, string> = {
  like_new: "Like New",
  good: "Good",
  fair: "Fair",
  needs_repair: "Needs Repair",
};

interface ListingCardProps {
  listing: ListingCardType;
  onToggleWishlist?: (listingId: number, isWishlisted: boolean) => void;
  isTogglingWishlist?: boolean;
  actionsSlot?: React.ReactNode;
}

export function ListingCard({
  listing,
  onToggleWishlist,
  isTogglingWishlist = false,
  actionsSlot,
}: ListingCardProps) {
  const discountPercent =
    listing.original_price && listing.original_price > listing.price
      ? Math.round(
          ((listing.original_price - listing.price) / listing.original_price) *
            100
        )
      : null;

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-2xl border border-sage-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-primary-300 hover:shadow-md dark:border-ink-800 dark:bg-ink-900">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-sage-50 dark:bg-ink-800">
        <Link
          to={`/listings/${listing.id}`}
          className="block h-full w-full"
          aria-label={`View ${listing.title}`}
        >
          {listing.cover_image ? (
            <img
              src={listing.cover_image}
              alt={listing.title}
              loading="lazy"
              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-4 text-center text-ink-500">
              <span className="text-xs font-semibold uppercase tracking-wider text-primary-600">
                {listing.category.name}
              </span>
              <span className="text-xs">No photo uploaded</span>
            </div>
          )}
        </Link>

        {/* Badges */}
        <div className="pointer-events-none absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          {listing.is_boosted && (
            <span className="rounded-full bg-accent-500 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-sm">
              Featured
            </span>
          )}
          <span className="rounded-full bg-ink-900/75 px-2.5 py-0.5 text-[11px] font-medium text-background backdrop-blur-sm">
            {CONDITION_LABELS[listing.condition]}
          </span>
        </div>

        {/* Wishlist toggle button */}
        {onToggleWishlist && (
          <button
            type="button"
            disabled={isTogglingWishlist}
            onClick={(e) => {
              e.preventDefault();
              onToggleWishlist(listing.id, listing.is_wishlisted);
            }}
            aria-label={
              listing.is_wishlisted
                ? "Remove from wishlist"
                : "Save to wishlist"
            }
            className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ink-800 shadow-sm backdrop-blur transition hover:bg-white disabled:opacity-50 dark:bg-ink-900/90 dark:text-background"
          >
            <svg
              viewBox="0 0 24 24"
              className={`h-4 w-4 ${
                listing.is_wishlisted
                  ? "fill-accent-500 text-accent-500"
                  : "fill-none stroke-current"
              }`}
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
              />
            </svg>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-3.5">
        <div>
          <div className="flex items-center justify-between gap-2 text-xs text-ink-600 dark:text-sage-300">
            <span className="truncate font-medium text-primary-600 dark:text-primary-300">
              {listing.category.name}
            </span>
            <span>
              {listing.age_months === 0
                ? "< 1 mo old"
                : `${listing.age_months} mo old`}
            </span>
          </div>

          <Link
            to={`/listings/${listing.id}`}
            className="mt-1 line-clamp-2 text-sm font-semibold text-ink-900 group-hover:text-primary-600 dark:text-background dark:group-hover:text-primary-300"
          >
            {listing.title}
          </Link>
        </div>

        <div className="mt-3 pt-2 border-t border-sage-100 dark:border-ink-800">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-bold text-ink-900 dark:text-background">
              {formatPaise(listing.price)}
            </span>
            {listing.original_price && listing.original_price > listing.price && (
              <span className="text-xs text-ink-500 line-through">
                {formatPaise(listing.original_price)}
              </span>
            )}
            {discountPercent && (
              <span className="ml-auto rounded bg-sage-100 px-1.5 py-0.5 text-[11px] font-semibold text-sage-800 dark:bg-sage-900/40 dark:text-sage-200">
                {discountPercent}% OFF
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-center justify-between text-xs text-ink-600 dark:text-sage-300">
            <span className="flex items-center gap-1 text-[11px] font-medium text-sage-700 dark:text-sage-400">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Verified Campus Item
            </span>
            {listing.status !== "active" && (
              <span className="rounded bg-ink-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-ink-700 dark:bg-ink-800 dark:text-sage-200">
                {listing.status}
              </span>
            )}
          </div>

          {/* Quick Buy Now & Cart/Save actions */}
          <div className="mt-3 flex items-center gap-2">
            <Link
              to={`/listings/${listing.id}`}
              className="flex-1 rounded-xl bg-accent-500 py-2 text-center text-xs font-bold text-white shadow-xs transition hover:bg-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500"
            >
              Buy Now
            </Link>
            {onToggleWishlist && (
              <button
                type="button"
                disabled={isTogglingWishlist}
                onClick={(e) => {
                  e.preventDefault();
                  onToggleWishlist(listing.id, listing.is_wishlisted);
                }}
                title={listing.is_wishlisted ? "Remove from wishlist" : "Add to Cart / Save"}
                className={`flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-xl border text-xs transition ${
                  listing.is_wishlisted
                    ? "border-accent-400 bg-accent-50 text-accent-600 dark:bg-accent-950 dark:text-accent-300"
                    : "border-sage-200 bg-white text-ink-600 hover:bg-sage-50 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                }`}
              >
                <svg
                  viewBox="0 0 24 24"
                  className={`h-4 w-4 ${
                    listing.is_wishlisted
                      ? "fill-accent-500 text-accent-500"
                      : "fill-none stroke-current"
                  }`}
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                  />
                </svg>
              </button>
            )}
          </div>

          {actionsSlot && <div className="mt-2">{actionsSlot}</div>}
        </div>
      </div>
    </article>
  );
}
