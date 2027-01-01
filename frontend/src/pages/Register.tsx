import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ShieldCheck, Building2, AlertCircle, X } from "lucide-react";
import { registerSchema, type RegisterFormValues } from "@/lib/validators";
import { api, extractApiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { useCollegesQuery } from "@/hooks/useAuth";

interface CollegeRequestForm {
  collegeName: string;
  emailDomain: string;
  cityState: string;
  note: string;
}

const EMPTY_REQUEST: CollegeRequestForm = {
  collegeName: "",
  emailDomain: "",
  cityState: "",
  note: "",
};

export function Register() {
  const navigate = useNavigate();
  const addToast = useUIStore((s) => s.addToast);
  const setPendingVerificationEmail = useAuthStore(
    (s) => s.setPendingVerificationEmail
  );
  const {
    data: colleges,
    isLoading: isLoadingColleges,
    isError: isCollegesError,
    refetch: refetchColleges,
  } = useCollegesQuery();

  const [serverError, setServerError] = useState<string | null>(null);
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestForm, setRequestForm] = useState<CollegeRequestForm>(EMPTY_REQUEST);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSubmitted, setRequestSubmitted] = useState(false);

  useEffect(() => {
    if (!requestOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setRequestOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [requestOpen]);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      full_name: "",
      email: "",
      mobile_number: "",
      college_id: 0,
      password: "",
      confirm_password: "",
      hostel_or_dept: "",
      study_year: "",
      accept_privacy: false,
      accept_terms: false,
    },
  });

  const selectedCollegeId = Number(watch("college_id") || 0);
  const selectedCollege = colleges?.find((c) => c.id === selectedCollegeId);

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const payload = {
        full_name: values.full_name,
        email: values.email,
        mobile_number: values.mobile_number,
        college_id: Number(values.college_id),
        password: values.password,
        confirm_password: values.confirm_password,
        hostel_or_dept: values.hostel_or_dept || "",
        study_year:
          values.study_year === "" || values.study_year === undefined
            ? null
            : Number(values.study_year),
      };
      await api.post("/auth/register/", payload);
      setPendingVerificationEmail(values.email.trim().toLowerCase());
      navigate("/verify-otp");
    } catch (error) {
      const { detail } = extractApiError(
        error,
        "Could not create account. Please check your details."
      );
      setServerError(detail);
    }
  };

  const handleRequestCollegeSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !requestForm.collegeName.trim() ||
      !requestForm.emailDomain.trim() ||
      !requestForm.cityState.trim()
    ) {
      setRequestError(
        "Please enter your college name, official email domain, and city/state."
      );
      return;
    }
    setRequestError(null);
    setRequestSubmitted(true);
    addToast({
      title: "College request prepared!",
      description: "Send the pre-filled email copy to support@seniorse.in.",
      variant: "success",
    });
  };

  const requestMailtoHref = `mailto:support@seniorse.in?subject=${encodeURIComponent(
    `SeniorSe College Onboarding Request — ${requestForm.collegeName.trim()}`
  )}&body=${encodeURIComponent(
    [
      `College Name: ${requestForm.collegeName.trim()}`,
      `Official Email Domain: ${requestForm.emailDomain.trim()}`,
      `City & State: ${requestForm.cityState.trim()}`,
      requestForm.note.trim() ? `Notes: ${requestForm.note.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n")
  )}`;

  return (
    <section className="mx-auto max-w-xl py-6">
      <div className="rounded-3xl border border-sage-200 bg-background-50 p-6 shadow-sm sm:p-8 dark:border-ink-700 dark:bg-ink-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary dark:text-primary-300">
          <ShieldCheck className="h-4 w-4" />
          <span>Verified Campus Registration</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
          Create Your Student Account
        </h1>
        <p className="mt-1 text-sm text-ink-600 dark:text-background-300">
          Only verified students with an official college email domain can join
          SeniorSe. We will send a 6-digit OTP to verify ownership.
        </p>

        {/* Supported Colleges Box (with Loading, Empty, and Error states) */}
        <div className="mt-5 rounded-2xl border border-sage-200 bg-background p-4 dark:border-ink-700 dark:bg-ink-900">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-600 dark:text-background-300">
            <Building2 className="h-3.5 w-3.5 text-primary" />
            <span>Active Supported Colleges</span>
          </div>

          {isLoadingColleges && (
            <div
              role="status"
              aria-label="Loading supported colleges"
              className="mt-2 flex gap-2"
            >
              <div className="h-6 w-28 animate-pulse rounded-lg bg-sage-200 dark:bg-ink-700" />
              <div className="h-6 w-28 animate-pulse rounded-lg bg-sage-200 dark:bg-ink-700" />
            </div>
          )}

          {isCollegesError && (
            <div className="mt-2 flex items-center justify-between text-xs text-accent">
              <span>Unable to load supported colleges list.</span>
              <button
                type="button"
                onClick={() => refetchColleges()}
                className="font-semibold underline"
              >
                Retry
              </button>
            </div>
          )}

          {!isLoadingColleges && !isCollegesError && colleges?.length === 0 && (
            <p className="mt-2 text-xs text-ink-500">
              No active colleges configured yet.
            </p>
          )}

          {!isLoadingColleges &&
            !isCollegesError &&
            colleges &&
            colleges.length > 0 && (
              <div className="mt-2.5 flex flex-wrap gap-2">
                {colleges.map((c) => (
                  <span
                    key={c.id}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-sage-200 bg-sage-50 px-2.5 py-1 text-xs font-medium text-ink dark:border-ink-700 dark:bg-ink-800 dark:text-background"
                  >
                    <span className="font-semibold text-primary dark:text-primary-300">
                      @{c.email_domain}
                    </span>
                    <span className="text-ink-500 dark:text-background-400">
                      ({c.name})
                    </span>
                  </span>
                ))}
              </div>
            )}
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-2xl border border-accent-200 bg-accent-50 p-3.5 text-xs font-medium text-accent-800 dark:border-accent-800 dark:bg-ink-900 dark:text-accent-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>{serverError}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="mt-6 space-y-4"
        >
          <div>
            <label
              htmlFor="full_name"
              className="block text-xs font-semibold text-ink dark:text-background"
            >
              Full Name
            </label>
            <input
              id="full_name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Aarav Sharma"
              {...register("full_name")}
              className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
            />
            {errors.full_name && (
              <p className="mt-1 text-xs font-medium text-accent">
                {errors.full_name.message}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="college_id"
              className="block text-xs font-semibold text-ink dark:text-background"
            >
              Select Your College
            </label>
            <select
              id="college_id"
              {...register("college_id")}
              defaultValue={0}
              className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
            >
              <option value={0}>Choose your college...</option>
              {colleges?.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} (@{c.email_domain})
                </option>
              ))}
            </select>
            {errors.college_id && (
              <p className="mt-1 text-xs font-medium text-accent">
                {errors.college_id.message}
              </p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="email"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                Official College Email
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder={
                  selectedCollege
                    ? `you@${selectedCollege.email_domain}`
                    : "you@imsec.ac.in"
                }
                {...register("email")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="mobile_number"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                Mobile Number
              </label>
              <input
                id="mobile_number"
                type="tel"
                autoComplete="tel"
                placeholder="e.g. 9876543210"
                {...register("mobile_number")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {errors.mobile_number && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {errors.mobile_number.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="password"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                Password (min 8 chars)
              </label>
              <input
                id="password"
                type="password"
                autoComplete="new-password"
                placeholder="Create a strong password"
                {...register("password")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {errors.password && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {errors.password.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm_password"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                Re-enter Password
              </label>
              <input
                id="confirm_password"
                type="password"
                autoComplete="new-password"
                placeholder="Re-enter your password"
                {...register("confirm_password")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {errors.confirm_password && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {errors.confirm_password.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="hostel_or_dept"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                Department / Branch (Optional)
              </label>
              <input
                id="hostel_or_dept"
                type="text"
                placeholder="e.g. CSE / IT"
                {...register("hostel_or_dept")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {errors.hostel_or_dept && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {errors.hostel_or_dept.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="study_year"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                Study Year (Optional, 1–6)
              </label>
              <input
                id="study_year"
                type="number"
                min={1}
                max={6}
                placeholder="e.g. 3"
                {...register("study_year")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {errors.study_year && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {errors.study_year.message}
                </p>
              )}
            </div>
          </div>

          <div className="space-y-2.5 rounded-2xl border border-sage-200 bg-background p-3.5 dark:border-ink-700 dark:bg-ink-900">
            <div>
              <label
                htmlFor="reg_accept_privacy"
                className="flex cursor-pointer items-center gap-2.5 text-xs leading-snug text-ink-700 dark:text-background-200"
              >
                <input
                  id="reg_accept_privacy"
                  type="checkbox"
                  {...register("accept_privacy")}
                  className="h-4 w-4 shrink-0 rounded border-sage-300 accent-primary focus:ring-primary"
                />
                <span>
                  I have read and agree to the{" "}
                  <Link
                    to="/privacy-policy"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline hover:text-primary-700 dark:text-primary-300"
                  >
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {errors.accept_privacy && (
                <p className="mt-1 pl-6 text-xs font-medium text-accent">
                  {errors.accept_privacy.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg_accept_terms"
                className="flex cursor-pointer items-center gap-2.5 text-xs leading-snug text-ink-700 dark:text-background-200"
              >
                <input
                  id="reg_accept_terms"
                  type="checkbox"
                  {...register("accept_terms")}
                  className="h-4 w-4 shrink-0 rounded border-sage-300 accent-primary focus:ring-primary"
                />
                <span>
                  I have read and agree to the{" "}
                  <Link
                    to="/terms"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-primary underline hover:text-primary-700 dark:text-primary-300"
                  >
                    Terms &amp; Conditions
                  </Link>
                  .
                </span>
              </label>
              {errors.accept_terms && (
                <p className="mt-1 pl-6 text-xs font-medium text-accent">
                  {errors.accept_terms.message}
                </p>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-background shadow-sm transition hover:bg-primary-700 disabled:opacity-60"
          >
            {isSubmitting ? "Sending 6-Digit OTP..." : "Send Verification OTP"}
          </button>

          <p className="text-center text-xs text-ink-600 dark:text-background-300">
            <button
              type="button"
              onClick={() => {
                setRequestError(null);
                setRequestSubmitted(false);
                setRequestOpen(true);
              }}
              className="font-semibold text-primary underline hover:text-primary-700 dark:text-primary-300"
            >
              Can&apos;t find your college. Click here
            </button>
          </p>
        </form>

        <p className="mt-5 text-center text-xs text-ink-600 dark:text-background-300">
          Already verified your college email?{" "}
          <Link
            to="/login"
            className="font-semibold text-primary hover:underline dark:text-primary-300"
          >
            Log in here
          </Link>
        </p>
      </div>

      {/* Request Your College Modal */}
      {requestOpen && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRequestOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="request-college-title"
            className="w-full max-w-md rounded-3xl border border-sage-200 bg-background-50 p-6 shadow-2xl dark:border-ink-700 dark:bg-ink-800"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary dark:text-primary-300">
                  Campus Onboarding
                </span>
                <h2
                  id="request-college-title"
                  className="mt-0.5 font-display text-xl font-bold text-ink dark:text-background"
                >
                  Request Your College
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close request modal"
                onClick={() => setRequestOpen(false)}
                className="rounded-xl border border-sage-200 p-1.5 text-ink-600 hover:bg-sage-100 dark:border-ink-600 dark:text-background-300 dark:hover:bg-ink-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {requestSubmitted ? (
              <div className="mt-4 space-y-4">
                <p className="rounded-2xl border border-sage-200 bg-background p-4 text-sm text-ink-700 dark:border-ink-700 dark:bg-ink-900 dark:text-background-200">
                  Your request for <strong>{requestForm.collegeName}</strong> (
                  <code>{requestForm.emailDomain}</code>) is ready. Send the
                  email copy to <strong>support@seniorse.in</strong> so our team
                  can add your campus.
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={requestMailtoHref}
                    className="inline-flex flex-1 items-center justify-center rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-background hover:bg-accent-700"
                  >
                    Send Request via Email →
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setRequestForm(EMPTY_REQUEST);
                      setRequestSubmitted(false);
                      setRequestOpen(false);
                    }}
                    className="rounded-xl border border-sage-300 px-4 py-2.5 text-xs font-semibold text-ink hover:bg-sage-100 dark:border-ink-600 dark:text-background dark:hover:bg-ink-700"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleRequestCollegeSubmit}
                noValidate
                className="mt-4 space-y-3"
              >
                <p className="text-xs text-ink-600 dark:text-background-300">
                  Tell us your college details and official email domain so we
                  can onboard your campus.
                </p>

                <div>
                  <label
                    htmlFor="req_college_name"
                    className="block text-xs font-semibold text-ink dark:text-background"
                  >
                    College Name *
                  </label>
                  <input
                    id="req_college_name"
                    type="text"
                    placeholder="e.g. ABES Engineering College"
                    value={requestForm.collegeName}
                    onChange={(e) =>
                      setRequestForm((prev) => ({
                        ...prev,
                        collegeName: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm text-ink focus:border-primary focus:outline-none dark:border-ink-600 dark:bg-ink-900 dark:text-background"
                  />
                </div>

                <div>
                  <label
                    htmlFor="req_email_domain"
                    className="block text-xs font-semibold text-ink dark:text-background"
                  >
                    Official Email Domain *
                  </label>
                  <input
                    id="req_email_domain"
                    type="text"
                    placeholder="e.g. @abes.ac.in"
                    value={requestForm.emailDomain}
                    onChange={(e) =>
                      setRequestForm((prev) => ({
                        ...prev,
                        emailDomain: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm text-ink focus:border-primary focus:outline-none dark:border-ink-600 dark:bg-ink-900 dark:text-background"
                  />
                </div>

                <div>
                  <label
                    htmlFor="req_city_state"
                    className="block text-xs font-semibold text-ink dark:text-background"
                  >
                    City &amp; State *
                  </label>
                  <input
                    id="req_city_state"
                    type="text"
                    placeholder="e.g. Ghaziabad, Uttar Pradesh"
                    value={requestForm.cityState}
                    onChange={(e) =>
                      setRequestForm((prev) => ({
                        ...prev,
                        cityState: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm text-ink focus:border-primary focus:outline-none dark:border-ink-600 dark:bg-ink-900 dark:text-background"
                  />
                </div>

                <div>
                  <label
                    htmlFor="req_note"
                    className="block text-xs font-semibold text-ink dark:text-background"
                  >
                    Note (Optional)
                  </label>
                  <textarea
                    id="req_note"
                    rows={2}
                    placeholder="Want to lead SeniorSe as Student Ambassador?"
                    value={requestForm.note}
                    onChange={(e) =>
                      setRequestForm((prev) => ({
                        ...prev,
                        note: e.target.value,
                      }))
                    }
                    className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm text-ink focus:border-primary focus:outline-none dark:border-ink-600 dark:bg-ink-900 dark:text-background"
                  />
                </div>

                {requestError && (
                  <p role="alert" className="text-xs font-medium text-accent">
                    {requestError}
                  </p>
                )}

                <div className="flex gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-xs font-bold text-background hover:bg-primary-700"
                  >
                    Prepare Request
                  </button>
                  <button
                    type="button"
                    onClick={() => setRequestOpen(false)}
                    className="rounded-xl border border-sage-300 px-4 py-2.5 text-xs font-semibold text-ink hover:bg-sage-100 dark:border-ink-600 dark:text-background dark:hover:bg-ink-700"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
