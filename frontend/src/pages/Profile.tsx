import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import {
  CheckCircle2,
  Circle,
  Package,
  Heart,
  Tag,
  PlusCircle,
  Settings,
  HelpCircle,
  Edit3,
  Camera,
  ShieldCheck,
  Star,
  AlertCircle,
  Trash2,
  X,
} from "lucide-react";
import { useAuthStore } from "@/store/authStore";
import { useUIStore } from "@/store/uiStore";
import { useUserReviews } from "@/hooks/useReviews";
import { api, extractApiError } from "@/lib/api";
import type { UserProfile } from "@/types";

interface CompletionStep {
  key: string;
  label: string;
  done: boolean;
}

const QUICK_LINKS = [
  {
    to: "/orders",
    label: "Your Orders",
    description: "Track purchases, sales & handover codes",
    icon: Package,
    accent: "bg-primary-50 text-primary dark:bg-ink-800 dark:text-primary-300",
  },
  {
    to: "/wishlist",
    label: "Wishlist",
    description: "Saved campus essentials & deals",
    icon: Heart,
    accent: "bg-accent-50 text-accent dark:bg-ink-800 dark:text-accent-300",
  },
  {
    to: "/my-listings",
    label: "My Listings",
    description: "Manage active, draft & sold items",
    icon: Tag,
    accent: "bg-sage-100 text-sage-800 dark:bg-ink-800 dark:text-sage-200",
  },
  {
    to: "/sell",
    label: "Sell an Item",
    description: "List pre-owned items for juniors",
    icon: PlusCircle,
    accent: "bg-primary-50 text-primary dark:bg-ink-800 dark:text-primary-300",
  },
  {
    to: "/settings",
    label: "Account Settings",
    description: "Password reset via OTP & preferences",
    icon: Settings,
    accent: "bg-sage-100 text-sage-800 dark:bg-ink-800 dark:text-sage-200",
  },
  {
    to: "/help",
    label: "Help & Safety",
    description: "Escrow rules, FAQs & campus trust",
    icon: HelpCircle,
    accent: "bg-accent-50 text-accent dark:bg-ink-800 dark:text-accent-300",
  },
];

function getAvatarUrl(avatar: string | null | undefined): string | null {
  if (!avatar) return null;
  if (avatar.startsWith("http://") || avatar.startsWith("https://")) return avatar;
  const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
  const origin = apiBase.replace(/\/api\/v1\/?$/, "");
  return `${origin}${avatar.startsWith("/") ? "" : "/"}${avatar}`;
}

export function Profile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user: currentUser, accessToken, setAuth, clearAuth } = useAuthStore();
  const addToast = useUIStore((s) => s.addToast);

  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(currentUser?.full_name || "");
  const [hostelOrDept, setHostelOrDept] = useState(currentUser?.hostel_or_dept || "");
  const [studyYear, setStudyYear] = useState(
    currentUser?.study_year ? String(currentUser.study_year) : ""
  );
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!currentUser) return;
    setFullName(currentUser.full_name || "");
    setHostelOrDept(currentUser.hostel_or_dept || "");
    setStudyYear(currentUser.study_year ? String(currentUser.study_year) : "");
  }, [currentUser]);

  useEffect(() => {
    return () => {
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
      }
    };
  }, [avatarPreview]);

  useEffect(() => {
    if (!deleteModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDeleteModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteModalOpen]);

  const { data: reviews, isLoading: reviewsLoading } = useUserReviews(currentUser?.id || 0);

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  // Strictly enforce own-profile-only access: redirect any other /profile/:id back to self
  const parsedId = id !== undefined ? Number(id) : currentUser.id;
  if (id !== undefined && (!Number.isInteger(parsedId) || parsedId !== currentUser.id)) {
    return <Navigate to={`/profile/${currentUser.id}`} replace />;
  }

  const completionSteps: CompletionStep[] = [
    { key: "name", label: "Full Name", done: Boolean(currentUser.full_name?.trim()) },
    {
      key: "college",
      label: "Verified College Email",
      done: Boolean(currentUser.is_email_verified && currentUser.college),
    },
    {
      key: "dept",
      label: "Department / Branch",
      done: Boolean(currentUser.hostel_or_dept?.trim()),
    },
    {
      key: "year",
      label: "Study Year",
      done: Boolean(currentUser.study_year && currentUser.study_year >= 1),
    },
    {
      key: "avatar",
      label: "Profile Photo",
      done: Boolean(currentUser.avatar),
    },
  ];

  const completedCount = completionSteps.filter((s) => s.done).length;
  const completionPct = Math.round((completedCount / completionSteps.length) * 100);
  const avatarSrc = avatarPreview || getAvatarUrl(currentUser.avatar);

  const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (avatarPreview) URL.revokeObjectURL(avatarPreview);
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    if (!fullName.trim()) {
      setSaveError("Full name cannot be empty.");
      return;
    }

    setSaving(true);
    try {
      let responseData: UserProfile;
      if (avatarFile) {
        const formData = new FormData();
        formData.append("full_name", fullName.trim());
        formData.append("hostel_or_dept", hostelOrDept.trim());
        if (studyYear) {
          formData.append("study_year", studyYear);
        }
        formData.append("avatar", avatarFile);
        const { data } = await api.patch<UserProfile>("/me/", formData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        responseData = data;
      } else {
        const { data } = await api.patch<UserProfile>("/me/", {
          full_name: fullName.trim(),
          hostel_or_dept: hostelOrDept.trim(),
          study_year: studyYear ? Number(studyYear) : null,
        });
        responseData = data;
      }

      if (accessToken) {
        setAuth(accessToken, responseData);
      }
      setAvatarFile(null);
      if (avatarPreview) {
        URL.revokeObjectURL(avatarPreview);
        setAvatarPreview(null);
      }
      setIsEditing(false);
      addToast({
        title: "Profile updated!",
        description: "Your campus profile details have been saved.",
        variant: "success",
      });
    } catch (err) {
      setSaveError(extractApiError(err, "Could not update profile.").detail);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async (e: FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") {
      setDeleteError('Please type "DELETE" to confirm permanent account deletion.');
      return;
    }
    if (!deletePassword) {
      setDeleteError("Please enter your current password.");
      return;
    }

    setDeleting(true);
    try {
      await api.delete("/me/", { data: { password: deletePassword } });
      setDeleteModalOpen(false);
      clearAuth();
      addToast({
        title: "Account deleted",
        description: "Your SeniorSe account has been removed.",
        variant: "info",
      });
      navigate("/", { replace: true });
    } catch (err) {
      setDeleteError(extractApiError(err, "Could not delete account.").detail);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 py-2">
      {/* Back Link */}
      <Link
        to="/browse"
        className="inline-block text-xs font-semibold text-primary hover:underline dark:text-primary-300"
      >
        ← Back to Campus Browse
      </Link>

      {/* Profile Header Card */}
      <section className="overflow-hidden rounded-3xl border border-sage-200 bg-background-50 p-6 shadow-sm sm:p-8 dark:border-ink-700 dark:bg-ink-800">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-sage-200 bg-primary shadow-md dark:border-ink-600">
              {avatarSrc ? (
                <img
                  src={avatarSrc}
                  alt={currentUser.full_name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center font-display text-3xl font-black text-background">
                  {currentUser.full_name ? currentUser.full_name.charAt(0).toUpperCase() : "U"}
                </div>
              )}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold text-ink dark:text-background">
                  {currentUser.full_name}
                </h1>
                {currentUser.is_email_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sage-100 px-2.5 py-0.5 text-[11px] font-bold text-sage-800 dark:bg-sage-900 dark:text-sage-200">
                    <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                    Verified Student
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs font-medium text-ink-600 sm:text-sm dark:text-background-300">
                {currentUser.college?.name || "Campus Community"}
                {currentUser.hostel_or_dept ? ` · ${currentUser.hostel_or_dept}` : ""}
                {currentUser.study_year ? ` · Year ${currentUser.study_year}` : ""}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-lg bg-accent-50 px-2.5 py-1 text-xs font-bold text-accent-800 dark:bg-ink-900 dark:text-accent-300">
                  <Star className="h-3.5 w-3.5 fill-current" />
                  {Number(currentUser.trust_score || 5).toFixed(1)} Trust Score
                </span>
                <span className="rounded-lg bg-primary-50 px-2.5 py-1 text-xs font-semibold capitalize text-primary dark:bg-ink-900 dark:text-primary-300">
                  {currentUser.role}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setSaveError(null);
              setIsEditing((prev) => !prev);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-4 py-2.5 text-xs font-bold text-background shadow-sm transition hover:bg-primary-700 sm:text-sm"
          >
            <Edit3 className="h-4 w-4" />
            {isEditing
              ? "Cancel Editing"
              : completionPct < 100
              ? "Complete Your Profile"
              : "Edit Profile"}
          </button>
        </div>

        {/* Profile Completion Progress */}
        <div className="mt-6 rounded-2xl border border-sage-200 bg-background p-4 dark:border-ink-600 dark:bg-ink-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ink dark:text-background">
                Profile Completion
              </h2>
              <p className="text-xs text-ink-600 dark:text-background-300">
                {completionPct === 100
                  ? "Your campus profile is 100% complete!"
                  : `${completedCount} of ${completionSteps.length} details completed`}
              </p>
            </div>
            <span
              data-testid="profile-completion-pct"
              className="rounded-full bg-primary-50 px-3 py-1 font-display text-sm font-extrabold text-primary dark:bg-primary-900 dark:text-primary-100"
            >
              {completionPct}%
            </span>
          </div>

          <div
            role="progressbar"
            aria-valuenow={completionPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile completion percentage"
            className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-sage-200 dark:bg-ink-700"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300 dark:bg-primary-400"
              style={{ width: `${completionPct}%` }}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {completionSteps.map((step) => (
              <span
                key={step.key}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-xs font-medium ${
                  step.done
                    ? "border-primary-300 bg-primary-50 text-primary-800 dark:border-primary-400/50 dark:bg-primary-900/70 dark:text-primary-100"
                    : "border-sage-300 bg-background-50 text-ink-700 dark:border-ink-600 dark:bg-ink-800 dark:text-background-200"
                }`}
              >
                {step.done ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-primary dark:text-primary-300" />
                ) : (
                  <Circle className="h-3.5 w-3.5 text-ink-400 dark:text-background-400" />
                )}
                {step.label}
              </span>
            ))}
          </div>
        </div>

        {/* Inline Complete / Edit Profile Form */}
        {isEditing && (
          <form
            onSubmit={handleSaveProfile}
            className="mt-6 space-y-4 rounded-2xl border border-sage-300 bg-background p-5 shadow-xs dark:border-ink-600 dark:bg-ink-900"
          >
            <h3 className="font-display text-base font-bold text-ink dark:text-background">
              Update Your Profile Details
            </h3>

            {saveError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-accent-300 bg-accent-50 p-3 text-xs font-medium text-accent-800 dark:border-accent-400/50 dark:bg-accent-900/50 dark:text-accent-100"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent dark:text-accent-300" />
                <span>{saveError}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <label
                htmlFor="profile_avatar_input"
                className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-sage-300 bg-background-50 px-3.5 py-2 text-xs font-semibold text-ink transition hover:bg-sage-100 dark:border-ink-600 dark:bg-ink-800 dark:text-background dark:hover:bg-ink-700"
              >
                <Camera className="h-4 w-4 text-primary dark:text-primary-300" />
                {avatarFile ? avatarFile.name : "Upload Profile Photo"}
              </label>
              <input
                id="profile_avatar_input"
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="sr-only"
              />
              {currentUser.avatar && !avatarFile && (
                <span className="text-xs text-ink-500 dark:text-background-300">
                  Photo uploaded
                </span>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="profile_full_name"
                  className="block text-xs font-semibold text-ink dark:text-background-100"
                >
                  Full Name
                </label>
                <input
                  id="profile_full_name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sage-300 bg-background-50 px-3 py-2 text-sm text-ink placeholder:text-ink-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-800 dark:text-background dark:placeholder:text-background-400 dark:focus:border-primary-300 dark:focus:ring-primary-300/25"
                />
              </div>

              <div>
                <label
                  htmlFor="profile_dept"
                  className="block text-xs font-semibold text-ink dark:text-background-100"
                >
                  Department / Branch
                </label>
                <input
                  id="profile_dept"
                  type="text"
                  placeholder="e.g. CSE / IT"
                  value={hostelOrDept}
                  onChange={(e) => setHostelOrDept(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sage-300 bg-background-50 px-3 py-2 text-sm text-ink placeholder:text-ink-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-800 dark:text-background dark:placeholder:text-background-400 dark:focus:border-primary-300 dark:focus:ring-primary-300/25"
                />
              </div>

              <div>
                <label
                  htmlFor="profile_year"
                  className="block text-xs font-semibold text-ink dark:text-background-100"
                >
                  Study Year (1–6)
                </label>
                <input
                  id="profile_year"
                  type="number"
                  min={1}
                  max={6}
                  placeholder="e.g. 3"
                  value={studyYear}
                  onChange={(e) => setStudyYear(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-sage-300 bg-background-50 px-3 py-2 text-sm text-ink placeholder:text-ink-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 dark:border-ink-600 dark:bg-ink-800 dark:text-background dark:placeholder:text-background-400 dark:focus:border-primary-300 dark:focus:ring-primary-300/25"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-primary px-5 py-2.5 text-xs font-bold text-background shadow-sm transition hover:bg-primary-700 disabled:opacity-60 dark:bg-primary-500 dark:hover:bg-primary-400"
              >
                {saving ? "Saving..." : "Save Profile"}
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-xl border border-sage-300 bg-background-50 px-4 py-2.5 text-xs font-semibold text-ink transition hover:bg-sage-100 dark:border-ink-600 dark:bg-ink-800 dark:text-background-200 dark:hover:bg-ink-700"
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Quick Account Options */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-ink dark:text-background">
          Your Account
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {QUICK_LINKS.map(({ to, label, description, icon: Icon, accent }) => (
            <Link
              key={to}
              to={to}
              className="group flex items-start gap-3.5 rounded-2xl border border-sage-200 bg-background-50 p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-primary hover:shadow-sm dark:border-ink-700 dark:bg-ink-800"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accent}`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-display text-sm font-bold text-ink group-hover:text-primary dark:text-background dark:group-hover:text-primary-300">
                  {label}
                </h3>
                <p className="mt-0.5 text-xs text-ink-600 dark:text-background-300">
                  {description}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Reviews Section */}
      <section className="space-y-3">
        <h2 className="font-display text-lg font-bold text-ink dark:text-background">
          Verified Campus Reviews ({reviews?.length ?? 0})
        </h2>

        {reviewsLoading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-2xl bg-sage-100 dark:bg-ink-800"
              />
            ))}
          </div>
        ) : !reviews || reviews.length === 0 ? (
          <div className="rounded-2xl border border-sage-200 bg-background-50 p-6 text-center text-xs text-ink-500 dark:border-ink-700 dark:bg-ink-800 dark:text-background-400">
            No completed transaction reviews yet. Reviews can only be submitted after a successful
            in-app handover exchange.
          </div>
        ) : (
          <div className="space-y-3">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="rounded-2xl border border-sage-200 bg-background-50 p-4 shadow-xs dark:border-ink-700 dark:bg-ink-800"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-amber-500">
                      {"★".repeat(rev.rating)}
                      <span className="text-sage-300 dark:text-ink-700">
                        {"★".repeat(5 - rev.rating)}
                      </span>
                    </span>
                    <span className="text-xs font-semibold text-ink-800 dark:text-background">
                      {rev.reviewer.full_name}
                    </span>
                  </div>
                  <span className="text-[11px] text-ink-500">
                    {new Date(rev.created_at).toLocaleDateString()}
                  </span>
                </div>
                {rev.comment && (
                  <p className="mt-2 text-xs leading-relaxed text-ink-700 dark:text-background-200">
                    &ldquo;{rev.comment}&rdquo;
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
      {/* Danger Zone: Delete Account */}
      <section className="rounded-3xl border border-accent-200 bg-accent-50/60 p-6 dark:border-accent-400/40 dark:bg-ink-800">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-bold text-accent-800 dark:text-accent-200">
              Delete Account
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-ink-700 dark:text-background-300">
              Permanently remove or anonymize your SeniorSe account, profile details, active
              listings, and saved wishlist. Active or disputed orders must be resolved first.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setDeletePassword("");
              setDeleteConfirmText("");
              setDeleteModalOpen(true);
            }}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-2xl border border-accent bg-accent px-4 py-2.5 text-xs font-bold text-background transition hover:bg-accent-700 dark:border-accent-400 dark:bg-accent-600 dark:hover:bg-accent-500"
          >
            <Trash2 className="h-4 w-4" />
            Delete Account
          </button>
        </div>
      </section>

      {/* Delete Account Confirmation Modal */}
      {deleteModalOpen && (
        <div
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeleteModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/70 p-4 backdrop-blur-sm"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-account-title"
            className="w-full max-w-md rounded-3xl border border-sage-200 bg-background-50 p-6 shadow-2xl dark:border-ink-600 dark:bg-ink-800"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-accent dark:text-accent-300">
                  Irreversible Action
                </span>
                <h2
                  id="delete-account-title"
                  className="mt-0.5 font-display text-xl font-bold text-ink dark:text-background"
                >
                  Delete Your Account
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close delete dialog"
                onClick={() => setDeleteModalOpen(false)}
                className="rounded-xl border border-sage-300 bg-background p-1.5 text-ink-600 hover:bg-sage-100 dark:border-ink-600 dark:bg-ink-900 dark:text-background-200 dark:hover:bg-ink-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleDeleteAccount} className="mt-4 space-y-4">
              <p className="text-xs leading-relaxed text-ink-600 dark:text-background-300">
                This action cannot be undone. Enter your current password and type{" "}
                <strong className="text-ink dark:text-background">DELETE</strong> to confirm.
              </p>

              <div>
                <label
                  htmlFor="delete_password"
                  className="block text-xs font-semibold text-ink dark:text-background-100"
                >
                  Current Password
                </label>
                <input
                  id="delete_password"
                  type="password"
                  autoComplete="current-password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password"
                  className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm text-ink placeholder:text-ink-400 focus:border-accent focus:outline-none dark:border-ink-600 dark:bg-ink-900 dark:text-background dark:placeholder:text-background-400"
                />
              </div>

              <div>
                <label
                  htmlFor="delete_confirm_text"
                  className="block text-xs font-semibold text-ink dark:text-background-100"
                >
                  Type DELETE to confirm
                </label>
                <input
                  id="delete_confirm_text"
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  className="mt-1 w-full rounded-xl border border-sage-300 bg-background px-3.5 py-2 text-sm text-ink placeholder:text-ink-400 focus:border-accent focus:outline-none dark:border-ink-600 dark:bg-ink-900 dark:text-background dark:placeholder:text-background-400"
                />
              </div>

              {deleteError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-accent-300 bg-accent-50 p-3 text-xs font-medium text-accent-800 dark:border-accent-400/50 dark:bg-accent-900/50 dark:text-accent-100"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-accent dark:text-accent-300" />
                  <span>{deleteError}</span>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <button
                  type="submit"
                  disabled={deleting}
                  className="flex-1 rounded-xl bg-accent px-4 py-2.5 text-xs font-bold text-background transition hover:bg-accent-700 disabled:opacity-60 dark:bg-accent-600 dark:hover:bg-accent-500"
                >
                  {deleting ? "Deleting..." : "Confirm Delete Account"}
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  className="rounded-xl border border-sage-300 bg-background-50 px-4 py-2.5 text-xs font-semibold text-ink hover:bg-sage-100 dark:border-ink-600 dark:bg-ink-900 dark:text-background-200 dark:hover:bg-ink-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
