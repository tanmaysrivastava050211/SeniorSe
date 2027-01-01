import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ImageGallery } from "../components/listings/ImageGallery";
import {
  useDeleteListing,
  useListingDetail,
  useToggleWishlist,
} from "../hooks/useListings";
import { useCreateOrder } from "../hooks/useOrders";
import { useBoostListing } from "../hooks/useAds";
import { ReportModal } from "../components/moderation/ReportModal";
import { formatPaise } from "../lib/money";
import { useAuthStore } from "../store/authStore";
import { useUIStore } from "../store/uiStore";
import type { ListingCondition } from "../types";

const CONDITION_LABELS: Record<ListingCondition, string> = {
  like_new: "Like New",
  good: "Good",
  fair: "Fair",
  needs_repair: "Needs Repair",
};

export function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const addToast = useUIStore((s) => s.addToast);
  const listingId = id ? Number(id) : null;

  const { data: listing, isLoading, isError } = useListingDetail(listingId);
  const toggleWishlist = useToggleWishlist();
  const deleteListing = useDeleteListing();
  const createOrder = useCreateOrder();
  const boostListing = useBoostListing(listingId || 0);

  const [showReportModal, setShowReportModal] = useState(false);
  const [showBoostSelect, setShowBoostSelect] = useState(false);

  if (isLoading) {
    return (
      <div
        role="status"
        aria-label="Loading listing details"
        className="grid grid-cols-1 gap-6 md:grid-cols-2"
      >
        <div className="aspect-[4/3] w-full animate-pulse rounded-2xl bg-sage-100 dark:bg-ink-800" />
        <div className="space-y-4 rounded-2xl border border-sage-200 bg-white p-6 dark:border-ink-800 dark:bg-ink-900">
          <div className="h-4 w-1/3 animate-pulse rounded bg-sage-100 dark:bg-ink-800" />
          <div className="h-7 w-4/5 animate-pulse rounded bg-sage-200 dark:bg-ink-700" />
          <div className="h-8 w-1/2 animate-pulse rounded bg-sage-200 dark:bg-ink-700" />
          <div className="h-24 w-full animate-pulse rounded bg-sage-100 dark:bg-ink-800" />
        </div>
      </div>
    );
  }

  if (isError || !listing) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-sage-200 bg-white p-8 text-center shadow-sm dark:border-ink-800 dark:bg-ink-900"
      >
        <h1 className="text-xl font-bold text-ink-900 dark:text-background">
          Listing Not Found
        </h1>
        <p className="mt-2 text-sm text-ink-600 dark:text-sage-300">
          This item may have been sold, removed, or belongs to a different
          college campus.
        </p>
        <Link
          to="/browse"
          className="mt-5 inline-block rounded-xl bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-600"
        >
          Back to Browse
        </Link>
      </div>
    );
  }

  const isSeller = user?.id === listing.seller.id;

  const handleDelete = async () => {
    await deleteListing.mutateAsync(listing.id);
    navigate("/my-listings");
  };

  return (
    <div className="space-y-6">
      <nav className="flex items-center gap-2 text-xs text-ink-600 dark:text-sage-300">
        <Link to="/browse" className="hover:text-primary-600">
          Browse
        </Link>
        <span>/</span>
        <span>{listing.category.name}</span>
        <span>/</span>
        <span className="truncate font-medium text-ink-900 dark:text-background">
          {listing.title}
        </span>
      </nav>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Image Gallery */}
        <div className="lg:col-span-7">
          <ImageGallery
            title={listing.title}
            images={listing.images}
            coverImage={listing.cover_image}
          />
        </div>

        {/* Right: Product Info & Direct Purchase Box */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-sage-200 bg-white p-6 shadow-sm dark:border-ink-800 dark:bg-ink-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 dark:bg-primary-900/40 dark:text-primary-200">
                {listing.category.name}
              </span>
              <span className="rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-sage-800 dark:bg-ink-800 dark:text-sage-200">
                Condition: {CONDITION_LABELS[listing.condition]}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold text-ink-900 dark:text-background">
              {listing.title}
            </h1>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-extrabold text-primary-600 dark:text-primary-300">
                {formatPaise(listing.price)}
              </span>
              {listing.original_price &&
                listing.original_price > listing.price && (
                  <span className="text-sm text-ink-500 line-through">
                    MRP {formatPaise(listing.original_price)}
                  </span>
                )}
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-sage-100 py-3 text-xs dark:border-ink-800">
              <div>
                <dt className="text-ink-500">Item Age</dt>
                <dd className="font-semibold text-ink-900 dark:text-background">
                  {listing.age_months === 0
                    ? "Less than 1 month"
                    : `${listing.age_months} months`}
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">Status</dt>
                <dd className="font-semibold uppercase text-ink-900 dark:text-background">
                  {listing.status}
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">Price Type</dt>
                <dd className="font-semibold text-ink-900 dark:text-background">
                  {listing.is_negotiable ? "Fixed / Value Priced" : "Fixed Price"}
                </dd>
              </div>
              <div>
                <dt className="text-ink-500">Campus Views</dt>
                <dd className="font-semibold text-ink-900 dark:text-background">
                  {listing.views_count}
                </dd>
              </div>
            </dl>

            {/* Seller / Buyer Actions (Zero Buyer-Seller Chat per Hard Rule #1) */}
            <div className="mt-5 space-y-3">
              {isSeller ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-3">
                    <Link
                      to={`/listing/${listing.id}/edit`}
                      className="flex-1 rounded-xl bg-primary-500 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-primary-600"
                    >
                      Edit Listing
                    </Link>
                    <button
                      type="button"
                      disabled={deleteListing.isPending}
                      onClick={handleDelete}
                      className="rounded-xl border border-accent-500 px-4 py-2.5 text-sm font-semibold text-accent-600 hover:bg-accent-50 disabled:opacity-50"
                    >
                      {deleteListing.isPending ? "Removing..." : "Remove Listing"}
                    </button>
                  </div>

                  {/* Seller Monetisation Boost Button */}
                  <div className="rounded-xl border border-sage-200 bg-sage-50/50 p-3 dark:border-ink-800 dark:bg-ink-800/60">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-ink-800 dark:text-background">
                        🚀 Boost Listing Visibility
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowBoostSelect(!showBoostSelect)}
                        className="text-xs font-bold text-primary-600 hover:underline dark:text-primary-300"
                      >
                        {showBoostSelect ? "Hide Plans" : "Choose Plan"}
                      </button>
                    </div>

                    {showBoostSelect && (
                      <div className="mt-2.5 grid grid-cols-3 gap-2">
                        {[
                          { plan: "3_days" as const, label: "3 Days", price: "₹29" },
                          { plan: "7_days" as const, label: "7 Days", price: "₹49" },
                          { plan: "14_days" as const, label: "14 Days", price: "₹79" },
                        ].map((b) => (
                          <button
                            key={b.plan}
                            type="button"
                            disabled={boostListing.isPending}
                            onClick={() => boostListing.mutate(b.plan)}
                            className="rounded-lg border border-primary-300 bg-white p-2 text-center text-[11px] font-bold text-primary-700 transition hover:bg-primary-50 dark:border-ink-700 dark:bg-ink-900 dark:text-primary-300"
                          >
                            <div>{b.label}</div>
                            <div className="text-[10px] text-ink-500">{b.price}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    disabled={listing.status !== "active" || createOrder.isPending}
                    onClick={() => {
                      if (!user) {
                        addToast({
                          title: "Login required",
                          description: "Please log in with your verified college email to purchase.",
                          variant: "info",
                        });
                        navigate(`/login?redirect=/listings/${listing.id}`);
                        return;
                      }
                      createOrder.mutate(listing.id, {
                        onSuccess: (order) => {
                          navigate(`/orders/${order.id}`);
                        },
                      });
                    }}
                    className="flex-1 rounded-xl bg-accent-500 px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-accent-600 disabled:opacity-50"
                  >
                    {createOrder.isPending
                      ? "Creating Escrow Order..."
                      : listing.status === "active"
                      ? `⚡ Buy Now · ${formatPaise(listing.price)}`
                      : `Unavailable (${listing.status})`}
                  </button>
                  <button
                    type="button"
                    disabled={toggleWishlist.isPending}
                    onClick={() => {
                      if (!user) {
                        addToast({
                          title: "Login required",
                          description: "Please log in to save items to your wishlist.",
                          variant: "info",
                        });
                        navigate("/login");
                        return;
                      }
                      toggleWishlist.mutate({
                        listingId: listing.id,
                        isWishlisted: listing.is_wishlisted,
                      });
                    }}
                    className="rounded-xl border border-sage-300 px-4 py-3 text-sm font-semibold text-ink-800 hover:bg-sage-100 dark:border-ink-700 dark:text-background dark:hover:bg-ink-800"
                  >
                    {listing.is_wishlisted ? "✓ Saved to Wishlist" : "🛒 Add to Cart / Save"}
                  </button>
                </div>
              )}
            </div>

            {/* Escrow & Privacy Protection Notice */}
            <div className="mt-5 rounded-xl bg-sage-50 p-3.5 text-xs text-ink-700 dark:bg-ink-800 dark:text-sage-200">
              <p className="font-semibold text-primary-700 dark:text-primary-300">
                100% Escrow Protected · Direct Checkout
              </p>
              <p className="mt-1">
                Your payment is held safely by SeniorSe until you inspect the
                item and share your 6-digit handover code. Personal email and
                phone numbers are never shared.
              </p>
            </div>
          </div>

          {/* Verified Seller Card (Public Summary Only — No Email/Phone) */}
          <div className="rounded-2xl border border-sage-200 bg-white p-5 shadow-sm dark:border-ink-800 dark:bg-ink-900">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Verified Campus Seller
            </h2>
            <div className="mt-2 flex items-center justify-between">
              <div>
                <Link
                  to={`/profile/${listing.seller.id}`}
                  className="text-sm font-bold text-ink-900 hover:underline dark:text-background"
                >
                  {listing.seller.full_name}
                </Link>
                <p className="text-xs text-ink-600 dark:text-sage-300">
                  {listing.seller.hostel_or_dept || "Verified Student"}
                  {listing.seller.study_year
                    ? ` · Year ${listing.seller.study_year}`
                    : ""}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-sage-100 px-3 py-1 text-xs font-semibold text-sage-800 dark:bg-ink-800 dark:text-sage-200">
                  ★ {Number(listing.seller.trust_score).toFixed(1)}/5.0 Trust
                </span>
              </div>
            </div>

            <div className="mt-4 border-t border-sage-100 pt-2.5 text-right dark:border-ink-800">
              <button
                type="button"
                onClick={() => setShowReportModal(true)}
                className="text-[11px] font-semibold text-accent-600 hover:underline"
              >
                Report this Listing ⚑
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Description Section */}
      <section className="rounded-2xl border border-sage-200 bg-white p-6 shadow-sm dark:border-ink-800 dark:bg-ink-900">
        <h2 className="text-base font-bold text-ink-900 dark:text-background">
          Item Description & Condition Details
        </h2>
        <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-700 dark:text-sage-200">
          {listing.description}
        </p>
      </section>

      {/* Report Modal */}
      <ReportModal
        targetType="listing"
        targetId={listing.id}
        targetTitle={listing.title}
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
      />
    </div>
  );
}
