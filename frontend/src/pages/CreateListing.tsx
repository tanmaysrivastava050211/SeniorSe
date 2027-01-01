import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { formatPaise, rupeesToPaise } from "../lib/money";
import {
  listingFormSchema,
  type ListingFormValues,
} from "../lib/validators";
import { useCategories, useCreateListing } from "../hooks/useListings";
import { PriceSuggestionCard } from "../components/ai/PriceSuggestionCard";

const STEPS = [
  "Category & Basics",
  "Condition & Pricing",
  "Photos & Publish",
] as const;

export function CreateListing() {
  const navigate = useNavigate();
  const { data: categories = [] } = useCategories();
  const createListing = useCreateListing();

  const [step, setStep] = useState<number>(0);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<ListingFormValues>({
    resolver: zodResolver(listingFormSchema),
    defaultValues: {
      category_id: 0,
      title: "",
      description: "",
      condition: "good",
      age_months: 6,
      price_rupees: 500,
      original_price_rupees: "",
      is_negotiable: false,
      status: "active",
    },
  });

  const watchedPrice = watch("price_rupees");
  const watchedTitle = watch("title");

  const handleNextStep = async () => {
    if (step === 0) {
      const valid = await trigger(["category_id", "title", "description"]);
      if (valid) setStep(1);
    } else if (step === 1) {
      const valid = await trigger([
        "condition",
        "age_months",
        "price_rupees",
        "original_price_rupees",
      ]);
      if (valid) setStep(2);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    const files = Array.from(e.target.files ?? []);
    if (files.length > 6) {
      setFileError("You can upload at most 6 images per listing.");
      return;
    }
    const oversized = files.find((f) => f.size > 5 * 1024 * 1024);
    if (oversized) {
      setFileError(`"${oversized.name}" exceeds the 5 MB limit.`);
      return;
    }
    setSelectedFiles(files);
  };

  const onSubmit = async (values: ListingFormValues) => {
    setSubmitError(null);
    try {
      const created = await createListing.mutateAsync({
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

      if (selectedFiles.length > 0) {
        setIsUploading(true);
        const formData = new FormData();
        selectedFiles.forEach((file) => formData.append("images", file));
        await api.post(`/listings/${created.id}/images/`, formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      navigate(`/listings/${created.id}`);
    } catch {
      setSubmitError(
        "Failed to create listing. Please check your inputs and try again."
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-ink-900 dark:text-background">
          Sell an Item on Your Campus
        </h1>
        <p className="mt-1 text-sm text-ink-600 dark:text-sage-300">
          Your listing will only be visible to verified students from your
          college.
        </p>
      </header>

      {/* Stepper */}
      <ol className="grid grid-cols-3 gap-2">
        {STEPS.map((label, idx) => (
          <li
            key={label}
            className={`rounded-xl border px-3 py-2 text-center text-xs font-semibold ${
              idx === step
                ? "border-primary-500 bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-200"
                : idx < step
                  ? "border-sage-300 bg-sage-50 text-sage-800 dark:border-ink-700 dark:bg-ink-800 dark:text-sage-200"
                  : "border-sage-200 bg-white text-ink-400 dark:border-ink-800 dark:bg-ink-900"
            }`}
          >
            {idx + 1}. {label}
          </li>
        ))}
      </ol>

      <form
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="space-y-5 rounded-2xl border border-sage-200 bg-white p-6 shadow-sm dark:border-ink-800 dark:bg-ink-900"
      >
        {submitError && (
          <div
            role="alert"
            className="rounded-xl border border-accent-300 bg-accent-50 p-3 text-xs font-medium text-accent-700"
          >
            {submitError}
          </div>
        )}

        {/* Step 0: Category & Basics */}
        {step === 0 && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="category_id"
                className="block text-sm font-medium text-ink-800 dark:text-sage-200"
              >
                Product Category
              </label>
              <select
                id="category_id"
                {...register("category_id")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
              >
                <option value={0}>Select a category...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category_id && (
                <p className="mt-1 text-xs text-accent-600">
                  {errors.category_id.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="title"
                className="block text-sm font-medium text-ink-800 dark:text-sage-200"
              >
                Item Title
              </label>
              <input
                id="title"
                type="text"
                placeholder="e.g. Casio FX-991CW Scientific Calculator"
                {...register("title")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-accent-600">
                  {errors.title.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="description"
                className="block text-sm font-medium text-ink-800 dark:text-sage-200"
              >
                Description & Accessories Included
              </label>
              <textarea
                id="description"
                rows={4}
                placeholder="Describe condition, usage history, accessories included (do not include phone numbers or emails)..."
                {...register("description")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-accent-600">
                  {errors.description.message}
                </p>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={handleNextStep}
                className="rounded-xl bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-600"
              >
                Next: Condition & Price
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Condition & Pricing */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="condition"
                  className="block text-sm font-medium text-ink-800 dark:text-sage-200"
                >
                  Condition
                </label>
                <select
                  id="condition"
                  {...register("condition")}
                  className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                >
                  <option value="like_new">Like New</option>
                  <option value="good">Good</option>
                  <option value="fair">Fair</option>
                  <option value="needs_repair">Needs Repair</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="age_months"
                  className="block text-sm font-medium text-ink-800 dark:text-sage-200"
                >
                  Age (in months)
                </label>
                <input
                  id="age_months"
                  type="number"
                  min={0}
                  max={240}
                  {...register("age_months")}
                  className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                />
                {errors.age_months && (
                  <p className="mt-1 text-xs text-accent-600">
                    {errors.age_months.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="price_rupees"
                  className="block text-sm font-medium text-ink-800 dark:text-sage-200"
                >
                  Asking Price (₹)
                </label>
                <input
                  id="price_rupees"
                  type="number"
                  min={1}
                  {...register("price_rupees")}
                  className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                />
                {errors.price_rupees && (
                  <p className="mt-1 text-xs text-accent-600">
                    {errors.price_rupees.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="original_price_rupees"
                  className="block text-sm font-medium text-ink-800 dark:text-sage-200"
                >
                  Original MRP (₹, optional)
                </label>
                <input
                  id="original_price_rupees"
                  type="number"
                  min={1}
                  placeholder="Optional"
                  {...register("original_price_rupees")}
                  className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                />
                {errors.original_price_rupees && (
                  <p className="mt-1 text-xs text-accent-600">
                    {errors.original_price_rupees.message}
                  </p>
                )}
              </div>
            </div>

            {/* AI Rule-based Fair Price Suggestion (Zero API Key Leak / Formula-based) */}
            <PriceSuggestionCard
              categoryId={Number(watch("category_id"))}
              originalPricePaise={
                watch("original_price_rupees")
                  ? rupeesToPaise(Number(watch("original_price_rupees")))
                  : undefined
              }
              condition={watch("condition")}
              ageMonths={Number(watch("age_months") || 0)}
              onApplyPrice={(paise) => {
                setValue("price_rupees", Math.round(paise / 100));
              }}
            />

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="rounded-xl border border-sage-300 px-4 py-2.5 text-sm font-medium text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-sage-200"
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleNextStep}
                className="rounded-xl bg-primary-500 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-600"
              >
                Next: Photos & Publish
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Photos & Publish */}
        {step === 2 && (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="listing-images"
                className="block text-sm font-medium text-ink-800 dark:text-sage-200"
              >
                Upload Item Photos (up to 6 images, max 5 MB each)
              </label>
              <input
                id="listing-images"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                multiple
                onChange={handleFileChange}
                className="mt-1.5 block w-full text-sm text-ink-700 file:mr-3 file:rounded-xl file:border-0 file:bg-primary-50 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-primary-700 hover:file:bg-primary-100 dark:text-sage-200"
              />
              {fileError && (
                <p className="mt-1 text-xs text-accent-600">{fileError}</p>
              )}
              {selectedFiles.length > 0 && (
                <p className="mt-1 text-xs text-sage-700 dark:text-sage-300">
                  {selectedFiles.length} photo(s) selected — EXIF metadata will
                  be stripped automatically.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-sage-50 p-4 text-xs text-ink-700 dark:bg-ink-800 dark:text-sage-200">
              <p className="font-semibold text-ink-900 dark:text-background">
                Listing Summary
              </p>
              <p className="mt-1">
                <strong>Title:</strong> {watchedTitle || "—"}
              </p>
              <p className="mt-0.5">
                <strong>Asking Price:</strong>{" "}
                {watchedPrice
                  ? formatPaise(rupeesToPaise(Number(watchedPrice)))
                  : "—"}
              </p>
            </div>

            <div>
              <label
                htmlFor="status"
                className="block text-sm font-medium text-ink-800 dark:text-sage-200"
              >
                Visibility
              </label>
              <select
                id="status"
                {...register("status")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
              >
                <option value="active">Publish Immediately to Campus</option>
                <option value="draft">Save as Draft</option>
              </select>
            </div>

            <div className="flex justify-between pt-2">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="rounded-xl border border-sage-300 px-4 py-2.5 text-sm font-medium text-ink-700 hover:bg-sage-100 dark:border-ink-700 dark:text-sage-200"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={isSubmitting || isUploading}
                className="rounded-xl bg-accent-500 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-accent-600 disabled:opacity-50"
              >
                {isSubmitting || isUploading
                  ? "Publishing..."
                  : "Publish Listing"}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
