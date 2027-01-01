import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FilterBar } from "../components/listings/FilterBar";
import { ListingCard } from "../components/listings/ListingCard";
import { ListingSkeletonGrid } from "../components/listings/ListingSkeletonGrid";
import { SponsorBanner } from "../components/ads/SponsorBanner";
import {
  useCategories,
  useListings,
  useToggleWishlist,
} from "../hooks/useListings";
import { useAuthStore } from "../store/authStore";
import type { ListingFilters } from "../types";

const INITIAL_FILTERS: ListingFilters = {
  ordering: "-created_at",
  page: 1,
};

export function Browse() {
  const user = useAuthStore((s) => s.user);
  const [searchParams, setSearchParams] = useSearchParams();

  const searchParam = searchParams.get("search") || undefined;
  const categoryParam = searchParams.get("category") || undefined;

  const [filters, setFilters] = useState<ListingFilters>(() => ({
    ...INITIAL_FILTERS,
    search: searchParam,
    category: categoryParam,
  }));

  // Synchronize URL search params whenever they change
  useEffect(() => {
    const currentSearch = searchParams.get("search") || undefined;
    const currentCat = searchParams.get("category") || undefined;

    setFilters((prev) => {
      if (prev.search === currentSearch && prev.category === currentCat) {
        return prev;
      }
      return {
        ...prev,
        search: currentSearch,
        category: currentCat,
        page: 1,
      };
    });
  }, [searchParams]);

  const handleFilterChange = (next: ListingFilters) => {
    setFilters(next);
    const newParams: Record<string, string> = {};
    if (next.search) newParams.search = next.search;
    if (next.category) newParams.category = next.category;
    setSearchParams(newParams, { replace: true });
  };

  const handleReset = () => {
    setFilters(INITIAL_FILTERS);
    setSearchParams({}, { replace: true });
  };

  const { data: categories = [] } = useCategories();
  const {
    data: paginated,
    isLoading,
    isError,
    refetch,
  } = useListings(filters);
  const toggleWishlist = useToggleWishlist();

  const listings = paginated?.results ?? [];

  return (
    <div className="space-y-6">
      {/* Campus Header Banner */}
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-sage-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center dark:border-ink-800 dark:bg-ink-900">
        <div>
          <span className="inline-flex items-center rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-900/40 dark:text-primary-200">
            {user?.college
              ? `${user.college.name} (${user.college.email_domain})`
              : "Verified Campus Marketplace"}
          </span>
          <h1 className="mt-2 text-2xl font-bold text-ink-900 dark:text-background">
            Browse Campus Listings
          </h1>
          <p className="mt-1 text-sm text-ink-600 dark:text-sage-300">
            100% college-scoped marketplace. Direct checkout with escrow handover
            code protection.
          </p>
        </div>
        <Link
          to="/sell"
          className="inline-flex items-center justify-center rounded-xl bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-accent-600"
        >
          + Sell an Item
        </Link>
      </header>

      {/* Campus Sponsor Banner Placement */}
      <SponsorBanner placement="browse_inline" />

      {/* Filter Bar */}
      <FilterBar
        categories={categories}
        filters={filters}
        onChange={handleFilterChange}
        onReset={handleReset}
      />

      {/* Category Quick Pills */}
      {categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() =>
              handleFilterChange({ ...filters, category: undefined, page: 1 })
            }
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              !filters.category
                ? "bg-primary-500 text-white"
                : "border border-sage-200 bg-white text-ink-700 hover:bg-sage-100 dark:border-ink-800 dark:bg-ink-900 dark:text-sage-200"
            }`}
          >
            All Items
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() =>
                handleFilterChange({ ...filters, category: cat.slug, page: 1 })
              }
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filters.category === cat.slug
                  ? "bg-primary-500 text-white"
                  : "border border-sage-200 bg-white text-ink-700 hover:bg-sage-100 dark:border-ink-800 dark:bg-ink-900 dark:text-sage-200"
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      )}

      {/* Results State */}
      {isLoading ? (
        <ListingSkeletonGrid count={8} />
      ) : isError ? (
        <div
          role="alert"
          className="rounded-2xl border border-accent-200 bg-accent-50 p-6 text-center dark:border-accent-800 dark:bg-ink-900"
        >
          <h2 className="text-base font-semibold text-accent-700 dark:text-accent-300">
            Could not load campus listings
          </h2>
          <p className="mt-1 text-sm text-ink-600 dark:text-sage-300">
            Please check your connection and try again.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-4 rounded-xl bg-primary-500 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600"
          >
            Retry
          </button>
        </div>
      ) : listings.length === 0 ? (
        <div className="rounded-2xl border border-sage-200 bg-white p-10 text-center shadow-sm dark:border-ink-800 dark:bg-ink-900">
          <h2 className="text-lg font-semibold text-ink-900 dark:text-background">
            No matching listings in your college yet
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-ink-600 dark:text-sage-300">
            Try clearing your search filters or be the first student on your
            campus to list an item in this category.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => setFilters(INITIAL_FILTERS)}
              className="rounded-xl border border-sage-300 px-4 py-2 text-sm font-medium text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-sage-200"
            >
              Clear Filters
            </button>
            <Link
              to="/sell"
              className="rounded-xl bg-primary-500 px-4 py-2 text-sm font-semibold text-white hover:bg-primary-600"
            >
              List an Item
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between text-xs text-ink-600 dark:text-sage-300">
            <span>
              Showing <strong>{listings.length}</strong> of{" "}
              <strong>{paginated?.count ?? listings.length}</strong> campus
              listings
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {listings.map((item) => (
              <ListingCard
                key={item.id}
                listing={item}
                isTogglingWishlist={toggleWishlist.isPending}
                onToggleWishlist={(listingId, isWishlisted) =>
                  toggleWishlist.mutate({ listingId, isWishlisted })
                }
              />
            ))}
          </div>

          {/* Pagination */}
          {(paginated?.previous || paginated?.next) && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={!paginated?.previous}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    page: Math.max(1, (prev.page ?? 1) - 1),
                  }))
                }
                className="rounded-xl border border-sage-300 px-4 py-2 text-sm font-medium text-ink-700 disabled:opacity-40 dark:border-ink-700 dark:text-sage-200"
              >
                Previous
              </button>
              <span className="text-sm font-medium text-ink-700 dark:text-sage-300">
                Page {filters.page ?? 1}
              </span>
              <button
                type="button"
                disabled={!paginated?.next}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    page: (prev.page ?? 1) + 1,
                  }))
                }
                className="rounded-xl border border-sage-300 px-4 py-2 text-sm font-medium text-ink-700 disabled:opacity-40 dark:border-ink-700 dark:text-sage-200"
              >
                Next
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
