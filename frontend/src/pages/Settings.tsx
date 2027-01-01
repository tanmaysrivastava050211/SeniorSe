import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  KeyRound,
  User as UserIcon,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { api, extractApiError } from "@/lib/api";
import {
  passwordResetRequestSchema,
  passwordResetConfirmSchema,
  type PasswordResetRequestFormValues,
  type PasswordResetConfirmFormValues,
} from "@/lib/validators";
import type { UserProfile } from "@/types";

export function Settings() {
  const { user, accessToken, setAuth } = useAuthStore();
  const [fullName, setFullName] = useState(user?.full_name || "");
  const [hostelOrDept, setHostelOrDept] = useState(user?.hostel_or_dept || "");
  const [studyYear, setStudyYear] = useState(
    user?.study_year ? String(user.study_year) : ""
  );
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [otpSent, setOtpSent] = useState(false);
  const [pwdMessage, setPwdMessage] = useState<string | null>(null);
  const [pwdError, setPwdError] = useState<string | null>(null);

  const requestForm = useForm<PasswordResetRequestFormValues>({
    resolver: zodResolver(passwordResetRequestSchema),
    defaultValues: { email: "" },
  });

  const confirmForm = useForm<PasswordResetConfirmFormValues>({
    resolver: zodResolver(passwordResetConfirmSchema),
    defaultValues: { email: "", code: "", new_password: "" },
  });

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMessage(null);
    setProfileError(null);
    setIsSavingProfile(true);
    try {
      const response = await api.patch<UserProfile>("/me/", {
        full_name: fullName.trim(),
        hostel_or_dept: hostelOrDept.trim(),
        study_year: studyYear ? Number(studyYear) : null,
      });
      if (accessToken) {
        setAuth(accessToken, response.data);
      }
      setProfileMessage("Profile updated successfully.");
    } catch (error) {
      setProfileError(extractApiError(error).detail);
    } finally {
      setIsSavingProfile(false);
    }
  };

  const onSendResetOtp = async (values: PasswordResetRequestFormValues) => {
    setPwdError(null);
    setPwdMessage(null);
    try {
      const email = values.email.trim().toLowerCase();
      const response = await api.post<{ message: string }>(
        "/auth/password-reset/",
        { email }
      );
      confirmForm.setValue("email", email);
      setOtpSent(true);
      setPwdMessage(
        response.data.message || "6-digit OTP sent to your college email."
      );
    } catch (error) {
      setPwdError(extractApiError(error).detail);
    }
  };

  const onConfirmResetOtp = async (values: PasswordResetConfirmFormValues) => {
    setPwdError(null);
    setPwdMessage(null);
    try {
      const response = await api.post<{ message: string }>(
        "/auth/password-reset/confirm/",
        values
      );
      setOtpSent(false);
      confirmForm.reset();
      setPwdMessage(
        response.data.message || "Your password has been updated via OTP."
      );
    } catch (error) {
      setPwdError(extractApiError(error).detail);
    }
  };

  return (
    <section className="mx-auto max-w-2xl space-y-6 py-4">
      <div>
        <h1 className="font-display text-2xl font-bold">Account Settings</h1>
        <p className="text-sm text-ink-600 dark:text-background-300">
          Manage your campus profile and reset your password via email OTP.
        </p>
      </div>

      {/* Profile Update Card */}
      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-2xl border border-sage-200 bg-background-50 p-6 shadow-sm dark:border-ink-700 dark:bg-ink-800"
      >
        <div className="flex items-center gap-2 text-sm font-bold">
          <UserIcon className="h-4 w-4 text-primary" />
          <span>Campus Profile Details</span>
        </div>

        {profileMessage && (
          <div className="flex items-center gap-2 rounded-xl bg-sage-100 p-3 text-xs font-medium text-sage-800">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <span>{profileMessage}</span>
          </div>
        )}
        {profileError && (
          <div className="flex items-center gap-2 rounded-xl bg-accent-50 p-3 text-xs font-medium text-accent-800">
            <AlertCircle className="h-4 w-4 text-accent" />
            <span>{profileError}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="settings_full_name"
            className="block text-xs font-semibold"
          >
            Full Name
          </label>
          <input
            id="settings_full_name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm dark:border-ink-600 dark:bg-ink-900"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="settings_dept"
              className="block text-xs font-semibold"
            >
              Department / Branch
            </label>
            <input
              id="settings_dept"
              type="text"
              value={hostelOrDept}
              onChange={(e) => setHostelOrDept(e.target.value)}
              className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm dark:border-ink-600 dark:bg-ink-900"
            />
          </div>
          <div>
            <label
              htmlFor="settings_year"
              className="block text-xs font-semibold"
            >
              Study Year (1–6)
            </label>
            <input
              id="settings_year"
              type="number"
              min={1}
              max={6}
              value={studyYear}
              onChange={(e) => setStudyYear(e.target.value)}
              className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm dark:border-ink-600 dark:bg-ink-900"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSavingProfile}
          className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-background hover:bg-primary-700 disabled:opacity-60"
        >
          {isSavingProfile ? "Saving..." : "Save Profile"}
        </button>
      </form>

      {/* Forgot / Reset Password via Email OTP Card (for logged-in users) */}
      <div className="space-y-4 rounded-2xl border border-sage-200 bg-background-50 p-6 shadow-sm dark:border-ink-700 dark:bg-ink-800">
        <div className="flex items-center gap-2 text-sm font-bold">
          <KeyRound className="h-4 w-4 text-accent" />
          <span>Forgot or Change Password (Email OTP Verification)</span>
        </div>
        <p className="text-xs text-ink-600 dark:text-background-300">
          Request a 6-digit OTP to your verified college email to set a new
          password (max 1 OTP per 30 minutes, max 3 attempts).
        </p>

        {pwdMessage && (
          <div className="flex items-center gap-2 rounded-xl bg-sage-100 p-3 text-xs font-medium text-sage-800">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            <span>{pwdMessage}</span>
          </div>
        )}
        {pwdError && (
          <div className="flex items-center gap-2 rounded-xl bg-accent-50 p-3 text-xs font-medium text-accent-800">
            <AlertCircle className="h-4 w-4 text-accent" />
            <span>{pwdError}</span>
          </div>
        )}

        {!otpSent ? (
          <form
            onSubmit={requestForm.handleSubmit(onSendResetOtp)}
            noValidate
            className="space-y-3"
          >
            <div>
              <label
                htmlFor="settings_reset_email"
                className="block text-xs font-semibold"
              >
                Confirm Your College Email
              </label>
              <input
                id="settings_reset_email"
                type="email"
                placeholder="you@imsec.ac.in"
                {...requestForm.register("email")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm dark:border-ink-600 dark:bg-ink-900"
              />
              {requestForm.formState.errors.email && (
                <p className="mt-1 text-xs text-accent">
                  {requestForm.formState.errors.email.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={requestForm.formState.isSubmitting}
              className="rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-background hover:bg-accent-700 disabled:opacity-60"
            >
              {requestForm.formState.isSubmitting
                ? "Sending OTP..."
                : "Send Password Reset OTP"}
            </button>
          </form>
        ) : (
          <form
            onSubmit={confirmForm.handleSubmit(onConfirmResetOtp)}
            noValidate
            className="space-y-3"
          >
            <div>
              <label
                htmlFor="settings_otp_code"
                className="block text-xs font-semibold"
              >
                6-Digit OTP Code
              </label>
              <input
                id="settings_otp_code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                placeholder="123456"
                {...confirmForm.register("code")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 font-mono text-sm font-bold tracking-widest dark:border-ink-600 dark:bg-ink-900"
              />
              {confirmForm.formState.errors.code && (
                <p className="mt-1 text-xs text-accent">
                  {confirmForm.formState.errors.code.message}
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="settings_new_password"
                className="block text-xs font-semibold"
              >
                New Password (min 8 chars)
              </label>
              <input
                id="settings_new_password"
                type="password"
                {...confirmForm.register("new_password")}
                className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm dark:border-ink-600 dark:bg-ink-900"
              />
              {confirmForm.formState.errors.new_password && (
                <p className="mt-1 text-xs text-accent">
                  {confirmForm.formState.errors.new_password.message}
                </p>
              )}
            </div>
            <button
              type="submit"
              disabled={confirmForm.formState.isSubmitting}
              className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-background hover:bg-primary-700 disabled:opacity-60"
            >
              {confirmForm.formState.isSubmitting
                ? "Updating..."
                : "Verify OTP & Save New Password"}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
