import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { KeyRound, AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { verifyOtpSchema, type VerifyOtpFormValues } from "@/lib/validators";
import { api, extractApiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { UserProfile } from "@/types";

interface VerifyOtpResponse {
  access: string;
  user: UserProfile;
}

export function VerifyOtp() {
  const navigate = useNavigate();
  const { pendingVerificationEmail, setAuth } = useAuthStore();
  const [serverError, setServerError] = useState<string | null>(null);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [isResending, setIsResending] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<VerifyOtpFormValues>({
    resolver: zodResolver(verifyOtpSchema),
    defaultValues: {
      email: pendingVerificationEmail || "",
      code: "",
    },
  });

  const onSubmit = async (values: VerifyOtpFormValues) => {
    setServerError(null);
    setResendMessage(null);
    try {
      const response = await api.post<VerifyOtpResponse>("/auth/verify-otp/", {
        email: values.email,
        code: values.code,
      });
      setAuth(response.data.access, response.data.user);
      navigate("/marketplace", { replace: true });
    } catch (error) {
      const { detail } = extractApiError(
        error,
        "Verification failed. Please check your 6-digit OTP."
      );
      setServerError(detail);
    }
  };

  const handleResend = async () => {
    setServerError(null);
    setResendMessage(null);
    const email = getValues("email")?.trim().toLowerCase();
    if (!email) {
      setServerError("Enter your college email address first to resend OTP.");
      return;
    }

    setIsResending(true);
    try {
      const response = await api.post<{ message: string }>("/auth/resend-otp/", {
        email,
      });
      setResendMessage(
        response.data.message || "A new 6-digit OTP has been sent."
      );
    } catch (error) {
      const { detail } = extractApiError(
        error,
        "Could not resend OTP. Remember: max 1 OTP can be sent every 30 minutes."
      );
      setServerError(detail);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <section className="mx-auto max-w-md py-6">
      <div className="rounded-3xl border border-sage-200 bg-background-50 p-6 shadow-sm sm:p-8 dark:border-ink-700 dark:bg-ink-800">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary dark:text-primary-300">
          <KeyRound className="h-4 w-4" />
          <span>6-Digit Email Verification</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold">
          Verify Your College OTP
        </h1>
        <p className="mt-1 text-sm text-ink-600 dark:text-background-300">
          Enter the 6-digit code sent to your college inbox. Codes expire in 10
          minutes.
        </p>

        {/* Strict OTP Security Notice */}
        <div className="mt-4 rounded-2xl border border-sage-200 bg-background p-3.5 text-xs text-ink-600 dark:border-ink-700 dark:bg-ink-900 dark:text-background-300">
          <div className="flex items-center gap-1.5 font-semibold text-ink dark:text-background">
            <ShieldAlert className="h-4 w-4 text-accent" />
            <span>Verification Rules</span>
          </div>
          <ul className="mt-1.5 list-inside list-disc space-y-1">
            <li>Maximum 1 OTP request allowed every 30 minutes.</li>
            <li>
              Maximum 3 wrong attempts allowed. After 3 failed attempts, the OTP
              is invalidated and you must contact the campus admin.
            </li>
          </ul>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-accent-200 bg-accent-50 p-3.5 text-xs font-medium text-accent-800 dark:border-accent-800 dark:bg-ink-900 dark:text-accent-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>{serverError}</span>
          </div>
        )}

        {resendMessage && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-sage-300 bg-sage-50 p-3.5 text-xs font-medium text-sage-800 dark:border-sage-700 dark:bg-ink-900 dark:text-sage-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>{resendMessage}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="mt-5 space-y-4"
        >
          <div>
            <label
              htmlFor="verify_email"
              className="block text-xs font-semibold text-ink dark:text-background"
            >
              College Email
            </label>
            <input
              id="verify_email"
              type="email"
              placeholder="you@imsec.ac.in"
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
              htmlFor="otp_code"
              className="block text-xs font-semibold text-ink dark:text-background"
            >
              6-Digit OTP Code
            </label>
            <input
              id="otp_code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              {...register("code")}
              className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-center font-mono text-lg font-bold tracking-[0.35em] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
            />
            {errors.code && (
              <p className="mt-1 text-xs font-medium text-accent">
                {errors.code.message}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-background shadow-sm transition hover:bg-primary-700 disabled:opacity-60"
          >
            {isSubmitting ? "Verifying OTP..." : "Verify & Enter Marketplace"}
          </button>
        </form>

        <div className="mt-5 flex items-center justify-between border-t border-sage-200 pt-4 text-xs dark:border-ink-700">
          <button
            type="button"
            disabled={isResending}
            onClick={handleResend}
            className="font-semibold text-primary hover:underline disabled:opacity-50 dark:text-primary-300"
          >
            {isResending ? "Sending..." : "Resend OTP (1 per 30 min)"}
          </button>
          <Link
            to="/register"
            className="text-ink-500 hover:text-ink dark:text-background-400"
          >
            Change email
          </Link>
        </div>
      </div>
    </section>
  );
}
