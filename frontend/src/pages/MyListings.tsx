import { Link } from "react-router-dom";
import { ListingCard } from "../components/listings/ListingCard";
import { ListingSkeletonGrid } from "../components/listings/ListingSkeletonGrid";
import { useDeleteListing, useMyListings } from "../hooks/useListings";

export function MyListings() {
  const { data: paginated, isLoading, isError, refetch } = useMyListings();
  const deleteListing = useDeleteListing();

  const listings = paginated?.results ?? [];

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-ink-900 dark:text-background">
            My Campus Listings
          </h1>
          <p className="mt-1 text-sm text-ink-600 dark:text-sage-300">
            Manage items you are selling on your college campus.
          </p>
        </div>
        <Link
          to="/sell"
          className="inline-flex items-center justify-center rounded-xl bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-accent-600"
        >
          + Create New Listing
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
            Could not load your listings.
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
            You haven&apos;t listed any items yet
          </h2>
          <p className="mt-1 text-sm text-ink-600 dark:text-sage-300">
            Turn your unused textbooks, calculators, or hostel gear into cash.
          </p>
          <Link
            to="/sell"
            className="mt-5 inline-block rounded-xl bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-600"
          >
            List Your First Item
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {listings.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              actionsSlot={
                <div className="flex gap-2">
                  <Link
                    to={`/listings/${item.id}/edit`}
                    className="flex-1 rounded-lg border border-primary-500 py-1.5 text-center text-xs font-semibold text-primary-600 hover:bg-primary-50 dark:text-primary-300"
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    disabled={deleteListing.isPending}
                    onClick={() => deleteListing.mutate(item.id)}
                    className="rounded-lg border border-accent-400 px-3 py-1.5 text-xs font-semibold text-accent-600 hover:bg-accent-50"
                  >
                    Remove
                  </button>
                </div>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
