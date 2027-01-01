import { Link } from "react-router-dom";
import { ListingCard } from "../components/listings/ListingCard";
import { ListingSkeletonGrid } from "../components/listings/ListingSkeletonGrid";
import { useMyWishlist, useToggleWishlist } from "../hooks/useListings";

export function Wishlist() {
  const { data: paginated, isLoading, isError, refetch } = useMyWishlist();
  const toggleWishlist = useToggleWishlist();

  const listings = paginated?.results ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 dark:text-background">
            Saved Wishlist
          </h1>
          <p className="mt-1 text-sm text-ink-600 dark:text-sage-300">
            Items you&apos;ve bookmarked from verified students on your campus.
          </p>
        </div>
        <Link
          to="/browse"
          className="inline-flex items-center justify-center rounded-xl border border-sage-300 px-4 py-2 text-sm font-semibold text-ink-800 hover:bg-sage-100 dark:border-ink-700 dark:text-background"
        >
          Browse More Items
        </Link>
      </header>

      {isLoading ? (
        <ListingSkeletonGrid count={4} />
      ) : isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-accent-200 bg-accent-50 p-6 text-center dark:border-accent-800 dark:bg-ink-900"
        >
          <p className="text-sm font-semibold text-accent-700">
            Could not load your wishlist.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-xl bg-primary-500 px-4 py-2 text-xs font-semibold text-white"
          >
            Retry
          </button>
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-sage-200 bg-white p-10 text-center shadow-sm dark:border-ink-800 dark:bg-ink-900">
          <h2 className="text-lg font-semibold text-ink-900 dark:text-background">
            Your wishlist is empty
          </h2>
          <p className="mt-1 text-sm text-ink-600 dark:text-sage-300">
            Tap the heart icon on any campus listing to bookmark it here.
          </p>
          <Link
            to="/browse"
            className="mt-5 inline-block rounded-xl bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-600"
          >
            Explore Campus Deals
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {listings.map((item) => (
            <ListingCard
              key={item.id}
              listing={{ ...item, is_wishlisted: true }}
              isTogglingWishlist={toggleWishlist.isPending}
              onToggleWishlist={(listingId) =>
                toggleWishlist.mutate({ listingId, isWishlisted: true })
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
