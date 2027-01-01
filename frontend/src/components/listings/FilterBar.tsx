import { rupeesToPaise } from "../../lib/money";
import type { Category, ListingCondition, ListingFilters } from "../../types";

interface FilterBarProps {
  categories: Category[];
  filters: ListingFilters;
  onChange: (next: ListingFilters) => void;
  onReset: () => void;
}

export function FilterBar({
  categories,
  filters,
  onChange,
  onReset,
}: FilterBarProps) {
  const minRupees =
    typeof filters.min_price === "number" ? filters.min_price / 100 : "";
  const maxRupees =
    typeof filters.max_price === "number" ? filters.max_price / 100 : "";

  return (
    <section
      aria-label="Filter campus listings"
      className="rounded-2xl border border-sage-200 bg-white p-4 shadow-sm dark:border-ink-800 dark:bg-ink-900"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {/* Search */}
        <div className="sm:col-span-2">
          <label
            htmlFor="filter-search"
            className="block text-xs font-medium text-ink-700 dark:text-sage-300"
          >
            Search Campus Items
          </label>
          <input
            id="filter-search"
            type="search"
            value={filters.search ?? ""}
            onChange={(e) =>
              onChange({ ...filters, search: e.target.value, page: 1 })
            }
            placeholder="Title or keyword (e.g. calculator, drafter)..."
            className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3 py-2 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
          />
        </div>

        {/* Category */}
        <div>
          <label
            htmlFor="filter-category"
            className="block text-xs font-medium text-ink-700 dark:text-sage-300"
          >
            Category
          </label>
          <select
            id="filter-category"
            value={filters.category ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                category: e.target.value || undefined,
                page: 1,
              })
            }
            className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3 py-2 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.slug}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Condition */}
        <div>
          <label
            htmlFor="filter-condition"
            className="block text-xs font-medium text-ink-700 dark:text-sage-300"
          >
            Condition
          </label>
          <select
            id="filter-condition"
            value={filters.condition ?? ""}
            onChange={(e) =>
              onChange({
                ...filters,
                condition: (e.target.value as ListingCondition) || "",
                page: 1,
              })
            }
            className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3 py-2 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
          >
            <option value="">Any Condition</option>
            <option value="like_new">Like New</option>
            <option value="good">Good</option>
            <option value="fair">Fair</option>
            <option value="needs_repair">Needs Repair</option>
          </select>
        </div>

        {/* Price Range (₹) */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label
              htmlFor="filter-min-price"
              className="block text-xs font-medium text-ink-700 dark:text-sage-300"
            >
              Min ₹
            </label>
            <input
              id="filter-min-price"
              type="number"
              min={0}
              value={minRupees}
              onChange={(e) => {
                const val = e.target.value;
                onChange({
                  ...filters,
                  min_price: val ? rupeesToPaise(Number(val)) : undefined,
                  page: 1,
                });
              }}
              placeholder="0"
              className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-2.5 py-2 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            />
          </div>
          <div>
            <label
              htmlFor="filter-max-price"
              className="block text-xs font-medium text-ink-700 dark:text-sage-300"
            >
              Max ₹
            </label>
            <input
              id="filter-max-price"
              type="number"
              min={0}
              value={maxRupees}
              onChange={(e) => {
                const val = e.target.value;
                onChange({
                  ...filters,
                  max_price: val ? rupeesToPaise(Number(val)) : undefined,
                  page: 1,
                });
              }}
              placeholder="Any"
              className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-2.5 py-2 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            />
          </div>
        </div>

        {/* Sort */}
        <div>
          <label
            htmlFor="filter-ordering"
            className="block text-xs font-medium text-ink-700 dark:text-sage-300"
          >
            Sort By
          </label>
          <div className="mt-1 flex items-center gap-2">
            <select
              id="filter-ordering"
              value={filters.ordering ?? "-created_at"}
              onChange={(e) =>
                onChange({
                  ...filters,
                  ordering: e.target.value as ListingFilters["ordering"],
                  page: 1,
                })
              }
              className="w-full rounded-xl border border-sage-300 bg-background px-3 py-2 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            >
              <option value="-created_at">Newest First</option>
              <option value="price">Price: Low to High</option>
              <option value="-price">Price: High to Low</option>
              <option value="created_at">Oldest First</option>
            </select>
            <button
              type="button"
              onClick={onReset}
              className="shrink-0 rounded-xl border border-sage-300 px-2.5 py-2 text-xs font-medium text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-sage-200 dark:hover:bg-ink-800"
            >
              Reset
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
