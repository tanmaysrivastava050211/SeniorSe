import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  useCategories,
  useDeleteListingImage,
  useListingDetail,
  useUpdateListing,
  useUploadListingImages,
} from "../hooks/useListings";
import { paiseToRupees, rupeesToPaise } from "../lib/money";
import {
  listingFormSchema,
  type ListingFormValues,
} from "../lib/validators";
import { useAuthStore } from "../store/authStore";

export function EditListing() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const listingId = id ? Number(id) : 0;

  const { data: categories = [] } = useCategories();
  const { data: listing, isLoading, isError } = useListingDetail(listingId);
  const updateListing = useUpdateListing(listingId);
  const uploadImages = useUploadListingImages(listingId);
  const deleteImage = useDeleteListingImage(listingId);

  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingFormSchema),
  });

  useEffect(() => {
    if (listing) {
      reset({
        category_id: listing.category.id,
        title: listing.title,
        description: listing.description,
        condition: listing.condition,
        age_months: listing.age_months,
        price_rupees: paiseToRupees(listing.price),
        original_price_rupees: listing.original_price
          ? paiseToRupees(listing.original_price)
          : "",
        is_negotiable: listing.is_negotiable,
        status: listing.status === "draft" ? "draft" : "active",
      });
    }
  }, [listing, reset]);

  if (isLoading) {
    return (
      <div
        role="status"
        className="mx-auto max-w-2xl rounded-2xl border border-sage-200 bg-white p-8 text-center dark:border-ink-800 dark:bg-ink-900"
      >
        Loading listing editor...
      </div>
    );
  }

  if (isError || !listing || (user && listing.seller.id !== user.id)) {
    return (
      <div
        role="alert"
        className="mx-auto max-w-2xl rounded-2xl border border-sage-200 bg-white p-8 text-center dark:border-ink-800 dark:bg-ink-900"
      >
        <h1 className="text-xl font-bold text-ink-900 dark:text-background">
          Cannot Edit Listing
        </h1>
        <p className="mt-2 text-sm text-ink-600 dark:text-sage-300">
          Only the verified seller who created this listing can edit it.
        </p>
        <Link
          to="/my-listings"
          className="mt-4 inline-block rounded-xl bg-primary-500 px-4 py-2 text-sm font-semibold text-white"
        >
          Back to My Listings
        </Link>
      </div>
    );
  }

  const onSubmit = async (values: ListingFormValues) => {
    setSubmitError(null);
    try {
      await updateListing.mutateAsync({
        category_id: Number(values.category_id),
        title: values.title.trim(),
        description: values.description.trim(),
        price: rupeesToPaise(Number(values.price_rupees)),
        original_price:
          typeof values.original_price_rupees === "number" &&
          !Number.isNaN(values.original_price_rupees)
            ? rupeesToPaise(values.original_price_rupees)
            : null,
        condition: values.condition,
        age_months: Number(values.age_months),
        is_negotiable: Boolean(values.is_negotiable),
        status: values.status,
      });
      navigate(`/listings/${listing.id}`);
    } catch {
      setSubmitError("Failed to update listing. Please check your inputs.");
    }
  };

  const handleUploadMore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setSubmitError(null);
    try {
      await uploadImages.mutateAsync(files);
    } catch {
      setSubmitError("Image upload failed (max 6 images, 5 MB each).");
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink-900 dark:text-background">
          Edit Listing
        </h1>
        <Link
          to={`/listings/${listing.id}`}
          className="text-sm font-medium text-primary-600 hover:underline"
        >
          Cancel
        </Link>
      </div>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-4 rounded-2xl border border-sage-200 bg-white p-6 shadow-sm dark:border-ink-800 dark:bg-ink-900"
      >
        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-accent-300 bg-accent-50 p-3 text-xs font-medium text-accent-700"
          >
            {submitError}
          </div>
        )}

        <div>
          <label
            htmlFor="edit-category"
            className="block text-sm font-medium text-ink-800 dark:text-sage-200"
          >
            Category
          </label>
          <select
            id="edit-category"
            {...register("category_id")}
            className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
          >
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="edit-title"
            className="block text-sm font-medium text-ink-800 dark:text-sage-200"
          >
            Title
          </label>
          <input
            id="edit-title"
            type="text"
            {...register("title")}
            className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
          />
          {errors.title && (
            <p className="mt-1 text-xs text-accent-600">
              {errors.title.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="edit-description"
            className="block text-sm font-medium text-ink-800 dark:text-sage-200"
          >
            Description
          </label>
          <textarea
            id="edit-description"
            rows={4}
            {...register("description")}
            className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
          />
          {errors.description && (
            <p className="mt-1 text-xs text-accent-600">
              {errors.description.message}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="edit-price"
              className="block text-sm font-medium text-ink-800 dark:text-sage-200"
            >
              Asking Price (₹)
            </label>
            <input
              id="edit-price"
              type="number"
              {...register("price_rupees")}
              className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            />
          </div>

          <div>
            <label
              htmlFor="edit-condition"
              className="block text-sm font-medium text-ink-800 dark:text-sage-200"
            >
              Condition
            </label>
            <select
              id="edit-condition"
              {...register("condition")}
              className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
            >
              <option value="like_new">Like New</option>
              <option value="good">Good</option>
              <option value="fair">Fair</option>
              <option value="needs_repair">Needs Repair</option>
            </select>
          </div>
        </div>

        {/* Existing Photos */}
        <div className="space-y-2 pt-2">
          <p className="text-sm font-medium text-ink-800 dark:text-sage-200">
            Photos ({listing.images.length}/6)
          </p>
          <div className="flex flex-wrap gap-3">
            {listing.images.map((img) => (
              <div
                key={img.id}
                className="relative h-20 w-24 overflow-hidden rounded-xl border border-sage-200"
              >
                <img
                  src={img.image}
                  alt="Listing item"
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => deleteImage.mutate(img.id)}
                  className="absolute right-1 top-1 rounded bg-ink-900/80 px-1.5 py-0.5 text-[10px] font-bold text-white"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
          {listing.images.length < 6 && (
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={handleUploadMore}
              className="mt-2 block w-full text-xs text-ink-600"
            />
          )}
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-xl bg-primary-500 px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50"
          >
            {isSubmitting ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>
    </div>
  );
}
