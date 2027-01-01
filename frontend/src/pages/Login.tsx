import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ShieldCheck,
  AlertCircle,
  KeyRound,
  CheckCircle2,
  ArrowLeft,
} from "lucide-react";
import {
  loginSchema,
  passwordResetRequestSchema,
  passwordResetConfirmSchema,
  type LoginFormValues,
  type PasswordResetRequestFormValues,
  type PasswordResetConfirmFormValues,
} from "@/lib/validators";
import { api, extractApiError } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";
import type { UserProfile } from "@/types";

interface LoginResponse {
  access: string;
  user: UserProfile;
}

type AuthMode = "login" | "forgot-request" | "forgot-confirm";

export function Login() {
  const navigate = useNavigate();
  const { setAuth, setPendingVerificationEmail } = useAuthStore();
  const [mode, setMode] = useState<AuthMode>("login");
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loginForm = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      accept_privacy: false,
      accept_terms: false,
    },
  });

  const resetRequestForm = useForm<PasswordResetRequestFormValues>({
    resolver: zodResolver(passwordResetRequestSchema),
    defaultValues: {
      email: "",
    },
  });

  const resetConfirmForm = useForm<PasswordResetConfirmFormValues>({
    resolver: zodResolver(passwordResetConfirmSchema),
    defaultValues: {
      email: "",
      code: "",
      new_password: "",
    },
  });

  const onLoginSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    setSuccessMessage(null);
    try {
      const response = await api.post<LoginResponse>("/auth/login/", {
        email: values.email,
        password: values.password,
      });
      setAuth(response.data.access, response.data.user);
      navigate("/marketplace", { replace: true });
    } catch (error) {
      const { detail, code } = extractApiError(
        error,
        "Invalid college email or password."
      );
      if (code === "email_not_verified") {
        setPendingVerificationEmail(values.email.trim().toLowerCase());
        navigate("/verify-otp");
        return;
      }
      setServerError(detail);
    }
  };

  const onForgotRequestSubmit = async (
    values: PasswordResetRequestFormValues
  ) => {
    setServerError(null);
    setSuccessMessage(null);
    try {
      const normalizedEmail = values.email.trim().toLowerCase();
      const response = await api.post<{ message: string }>(
        "/auth/password-reset/",
        { email: normalizedEmail }
      );
      resetConfirmForm.setValue("email", normalizedEmail);
      setSuccessMessage(
        response.data.message ||
          "6-digit password reset OTP sent to your college email."
      );
      setMode("forgot-confirm");
    } catch (error) {
      const { detail } = extractApiError(
        error,
        "Could not send password reset OTP. Remember: max 1 OTP per 30 minutes."
      );
      setServerError(detail);
    }
  };

  const onForgotConfirmSubmit = async (
    values: PasswordResetConfirmFormValues
  ) => {
    setServerError(null);
    setSuccessMessage(null);
    try {
      const response = await api.post<{ message: string }>(
        "/auth/password-reset/confirm/",
        values
      );
      loginForm.setValue("email", values.email);
      setSuccessMessage(
        response.data.message ||
          "Password reset successfully! Please log in with your new password."
      );
      setMode("login");
    } catch (error) {
      const { detail } = extractApiError(
        error,
        "Failed to reset password. Check your 6-digit OTP."
      );
      setServerError(detail);
    }
  };

  return (
    <section className="mx-auto max-w-md py-6">
      <div className="rounded-3xl border border-sage-200 bg-background-50 p-6 shadow-sm sm:p-8 dark:border-ink-700 dark:bg-ink-800">
        {mode === "login" && (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold text-primary dark:text-primary-300">
              <ShieldCheck className="h-4 w-4" />
              <span>Verified Campus Access</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold">
              Student Login
            </h1>
            <p className="mt-1 text-sm text-ink-600 dark:text-background-300">
              Sign in with your verified college email address (e.g.{" "}
              <code className="font-semibold">@imsec.ac.in</code>).
            </p>
          </>
        )}

        {mode === "forgot-request" && (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold text-primary dark:text-primary-300">
              <KeyRound className="h-4 w-4" />
              <span>Password Recovery via OTP</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold">
              Forgot Your Password?
            </h1>
            <p className="mt-1 text-sm text-ink-600 dark:text-background-300">
              Enter your college email to receive a 6-digit OTP (max 1 OTP every
              30 minutes).
            </p>
          </>
        )}

        {mode === "forgot-confirm" && (
          <>
            <div className="flex items-center gap-2 text-xs font-semibold text-primary dark:text-primary-300">
              <KeyRound className="h-4 w-4" />
              <span>Verify Reset OTP</span>
            </div>
            <h1 className="mt-2 font-display text-2xl font-bold">
              Set New Password
            </h1>
            <p className="mt-1 text-sm text-ink-600 dark:text-background-300">
              Enter the 6-digit OTP sent to your college email and choose a new
              password (max 3 wrong OTP attempts).
            </p>
          </>
        )}

        {serverError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-accent-200 bg-accent-50 p-3.5 text-xs font-medium text-accent-800 dark:border-accent-800 dark:bg-ink-900 dark:text-accent-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
            <span>{serverError}</span>
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-2xl border border-sage-300 bg-sage-50 p-3.5 text-xs font-medium text-sage-800 dark:border-sage-700 dark:bg-ink-900 dark:text-sage-200"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <span>{successMessage}</span>
          </div>
        )}

        {mode === "login" && (
          <form
            onSubmit={loginForm.handleSubmit(onLoginSubmit)}
            noValidate
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="login_email"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                College Email
              </label>
              <input
                id="login_email"
                type="email"
                autoComplete="email"
                placeholder="you@imsec.ac.in"
                {...loginForm.register("email")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {loginForm.formState.errors.email && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {loginForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login_password"
                  className="block text-xs font-semibold text-ink dark:text-background"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setServerError(null);
                    setSuccessMessage(null);
                    const currentEmail = loginForm.getValues("email");
                    if (currentEmail) {
                      resetRequestForm.setValue("email", currentEmail);
                    }
                    setMode("forgot-request");
                  }}
                  className="text-xs font-semibold text-primary hover:underline dark:text-primary-300"
                >
                  Forgot password?
                </button>
              </div>
              <input
                id="login_password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                {...loginForm.register("password")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {loginForm.formState.errors.password && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {loginForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-2.5 rounded-2xl border border-sage-200 bg-background p-3.5 dark:border-ink-700 dark:bg-ink-900">
              <div>
                <label
                  htmlFor="login_accept_privacy"
                  className="flex cursor-pointer items-center gap-2.5 text-xs leading-snug text-ink-700 dark:text-background-200"
                >
                  <input
                    id="login_accept_privacy"
                    type="checkbox"
                    {...loginForm.register("accept_privacy")}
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
                {loginForm.formState.errors.accept_privacy && (
                  <p className="mt-1 pl-6 text-xs font-medium text-accent">
                    {loginForm.formState.errors.accept_privacy.message}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="login_accept_terms"
                  className="flex cursor-pointer items-center gap-2.5 text-xs leading-snug text-ink-700 dark:text-background-200"
                >
                  <input
                    id="login_accept_terms"
                    type="checkbox"
                    {...loginForm.register("accept_terms")}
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
                {loginForm.formState.errors.accept_terms && (
                  <p className="mt-1 pl-6 text-xs font-medium text-accent">
                    {loginForm.formState.errors.accept_terms.message}
                  </p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={loginForm.formState.isSubmitting}
              className="w-full rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-background shadow-sm transition hover:bg-primary-700 disabled:opacity-60"
            >
              {loginForm.formState.isSubmitting
                ? "Signing in..."
                : "Log In to Campus Store"}
            </button>
          </form>
        )}

        {mode === "forgot-request" && (
          <form
            onSubmit={resetRequestForm.handleSubmit(onForgotRequestSubmit)}
            noValidate
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="reset_email"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                College Email
              </label>
              <input
                id="reset_email"
                type="email"
                placeholder="you@imsec.ac.in"
                {...resetRequestForm.register("email")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {resetRequestForm.formState.errors.email && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {resetRequestForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={resetRequestForm.formState.isSubmitting}
              className="w-full rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-background shadow-sm transition hover:bg-primary-700 disabled:opacity-60"
            >
              {resetRequestForm.formState.isSubmitting
                ? "Sending Reset OTP..."
                : "Send 6-Digit Reset OTP"}
            </button>

            <button
              type="button"
              onClick={() => {
                setServerError(null);
                setMode("login");
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold text-ink-600 hover:text-primary dark:text-background-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Login
            </button>
          </form>
        )}

        {mode === "forgot-confirm" && (
          <form
            onSubmit={resetConfirmForm.handleSubmit(onForgotConfirmSubmit)}
            noValidate
            className="mt-5 space-y-4"
          >
            <div>
              <label
                htmlFor="confirm_reset_email"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                College Email
              </label>
              <input
                id="confirm_reset_email"
                type="email"
                {...resetConfirmForm.register("email")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {resetConfirmForm.formState.errors.email && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {resetConfirmForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm_reset_code"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                6-Digit OTP Code
              </label>
              <input
                id="confirm_reset_code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                {...resetConfirmForm.register("code")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-center font-mono text-lg font-bold tracking-[0.35em] text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {resetConfirmForm.formState.errors.code && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {resetConfirmForm.formState.errors.code.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="confirm_new_password"
                className="block text-xs font-semibold text-ink dark:text-background"
              >
                New Password (minimum 8 characters)
              </label>
              <input
                id="confirm_new_password"
                type="password"
                autoComplete="new-password"
                placeholder="Enter your new password"
                {...resetConfirmForm.register("new_password")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2.5 text-sm text-ink focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-900 dark:text-background"
              />
              {resetConfirmForm.formState.errors.new_password && (
                <p className="mt-1 text-xs font-medium text-accent">
                  {resetConfirmForm.formState.errors.new_password.message}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={resetConfirmForm.formState.isSubmitting}
              className="w-full rounded-2xl bg-primary px-5 py-3 text-sm font-semibold text-background shadow-sm transition hover:bg-primary-700 disabled:opacity-60"
            >
              {resetConfirmForm.formState.isSubmitting
                ? "Updating Password..."
                : "Verify OTP & Reset Password"}
            </button>

            <button
              type="button"
              onClick={() => {
                setServerError(null);
                setMode("login");
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 py-2 text-xs font-semibold text-ink-600 hover:text-primary dark:text-background-300"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Login
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-xs text-ink-600 dark:text-background-300">
          New student on SeniorSe?{" "}
          <Link
            to="/register"
            className="font-semibold text-primary hover:underline dark:text-primary-300"
          >
            Verify your college email
          </Link>
        </p>
      </div>
    </section>
  );
}
