import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { useModerationReports, useUpdateReportStatus } from "@/hooks/useModeration";
import { EmptyState } from "@/components/common/EmptyState";
import { formatPaise } from "@/lib/money";
import type { Report } from "@/types";

export function ModerationDashboard() {
  const user = useAuthStore((s) => s.user);
  const isAuthorized = user?.role === "moderator" || user?.role === "admin";

  const { data: reports, isLoading, isError, refetch } = useModerationReports();
  const safeReports = Array.isArray(reports) ? reports : [];
  const [filter, setFilter] = useState<string>("all");
  const [activeReportForResolution, setActiveReportForResolution] = useState<Report | null>(null);
  const [resolutionNote, setResolutionNote] = useState("");

  const updateStatus = useUpdateReportStatus(activeReportForResolution?.id ?? 0);

  if (!isAuthorized) {
    return (
      <div className="rounded-2xl border border-sage-200 bg-white p-8 text-center shadow-xs dark:border-ink-700 dark:bg-ink-800">
        <h2 className="font-display text-xl font-bold text-ink-900 dark:text-background">
          Moderator Access Restricted
        </h2>
        <p className="mt-2 text-xs text-ink-600 dark:text-background-300">
          The Moderation Dashboard is strictly for verified campus moderators and administrators.
        </p>
        <Link
          to="/browse"
          className="mt-4 inline-block rounded-xl bg-primary-600 px-4 py-2 text-xs font-bold text-white hover:bg-primary-700"
        >
          Return to Campus Browse
        </Link>
      </div>
    );
  }

  const filteredReports = safeReports.filter((r) => {
    if (filter === "all") return true;
    return r.status === filter;
  });

  const handleResolve = (
    status: "resolved" | "dismissed",
    action: "none" | "delist_listing" | "suspend_user" = "none"
  ) => {
    if (!activeReportForResolution) return;

    updateStatus.mutate(
      {
        status,
        resolutionNote: resolutionNote.trim() || undefined,
        action,
      },
      {
        onSuccess: () => {
          setActiveReportForResolution(null);
          setResolutionNote("");
          refetch();
        },
      }
    );
  };

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-black text-ink-900 dark:text-background">
            Campus Moderation Dashboard
          </h1>
          <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
            Review reported campus listings, transactions, and student safety flags.
          </p>
        </div>
        <div className="flex gap-2">
          {["all", "open", "resolved", "dismissed"].map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setFilter(s)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold capitalize transition ${
                filter === s
                  ? "bg-primary-600 text-white"
                  : "border border-sage-200 bg-white text-ink-700 hover:bg-sage-50 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Educational Banner */}
      <div className="rounded-2xl border border-primary-200 bg-primary-50/60 p-4 dark:border-ink-700 dark:bg-ink-800">
        <div className="flex items-start gap-3">
          <span className="text-2xl">🛡</span>
          <div>
            <h3 className="font-display text-sm font-bold text-primary-900 dark:text-primary-200">
              What is Campus Moderation used for?
            </h3>
            <p className="mt-1 text-xs text-ink-700 dark:text-sage-300">
              The Moderation Dashboard is SeniorSe&apos;s campus safety and compliance center. It allows verified proctors and administrators to inspect student reports concerning prohibited campus items (alcohol, weapons, exam leaks), counterfeit notes, scam attempts, and policy violations. When any student flags a suspicious listing via &quot;Report this Listing&quot;, administrators can review it here, delist infringing items with 1 click, or suspend bad-faith accounts.
            </p>
          </div>
        </div>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-2xl border border-sage-200 bg-sage-100 dark:border-ink-800 dark:bg-ink-800"
            />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-xs text-red-800">
          Failed to load reports. Please retry.
        </div>
      ) : filteredReports.length === 0 ? (
        <EmptyState
          title="No reports to review"
          description="Your campus feed is currently clean and adhering to student safety guidelines."
        />
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              className="rounded-2xl border border-sage-200 bg-white p-5 shadow-xs dark:border-ink-700 dark:bg-ink-800"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                        report.status === "open"
                          ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-200"
                          : report.status === "resolved"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200"
                          : "bg-sage-100 text-sage-800 dark:bg-ink-800 dark:text-sage-300"
                      }`}
                    >
                      {report.status}
                    </span>
                    <span className="text-xs font-semibold text-ink-500">
                      Target: {report.target_type.toUpperCase()} #{report.target_id}
                    </span>
                    <span className="text-xs text-ink-400">
                      · {new Date(report.created_at).toLocaleString()}
                    </span>
                  </div>

                  {/* Target item / user details */}
                  {report.target_info?.title && (
                    <div className="mt-2 rounded-xl bg-sage-50 p-2 text-xs dark:bg-ink-800">
                      <span className="font-bold text-ink-900 dark:text-background">
                        Flagged Item: {report.target_info.title}
                      </span>
                      {report.target_info.price && (
                        <span className="ml-2 font-medium text-primary-600 dark:text-primary-300">
                          ({formatPaise(report.target_info.price)})
                        </span>
                      )}
                      {report.target_info.seller_name && (
                        <span className="ml-2 text-ink-500">
                          · Seller: {report.target_info.seller_name}
                        </span>
                      )}
                    </div>
                  )}

                  <h3 className="mt-2 text-sm font-bold text-ink-900 dark:text-background">
                    Reason: {report.reason}
                  </h3>

                  {report.details && (
                    <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
                      Details: "{report.details}"
                    </p>
                  )}

                  {report.resolution_note && (
                    <div className="mt-2 rounded-xl bg-sage-50 p-2.5 text-xs text-sage-800 dark:bg-ink-800 dark:text-sage-200">
                      <strong>Moderator Action:</strong> {report.resolution_note}
                    </div>
                  )}
                </div>

                {report.status === "open" && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReportForResolution(report);
                      setResolutionNote("");
                    }}
                    className="shrink-0 rounded-xl bg-primary-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-primary-700"
                  >
                    Take Action
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Resolution Action Modal */}
      {activeReportForResolution && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-md rounded-2xl border border-sage-200 bg-white p-6 shadow-2xl dark:border-ink-700 dark:bg-ink-800">
            <h3 className="font-display text-base font-bold text-ink-900 dark:text-background">
              Resolve Report #{activeReportForResolution.id}
            </h3>
            <p className="mt-1 text-xs text-ink-600 dark:text-background-300">
              Reason: {activeReportForResolution.reason}
            </p>

            <div className="mt-4 space-y-2">
              <label className="text-xs font-semibold text-ink-700 dark:text-background-200">
                Resolution Note (Optional)
              </label>
              <textarea
                rows={3}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="e.g. Verified harmless / Warning sent to student / Listing delisted..."
                className="w-full rounded-xl border border-sage-300 p-2.5 text-xs text-ink-900 focus:border-primary-500 focus:outline-none dark:border-ink-700 dark:bg-ink-800 dark:text-background"
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleResolve("resolved", "delist_listing")}
                disabled={updateStatus.isPending}
                className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-700"
              >
                🚫 Delist Listing
              </button>
              <button
                type="button"
                onClick={() => handleResolve("resolved", "suspend_user")}
                disabled={updateStatus.isPending}
                className="rounded-xl border border-red-300 bg-red-50 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950 dark:text-red-200"
              >
                ⚠️ Suspend User
              </button>
              <button
                type="button"
                onClick={() => handleResolve("dismissed")}
                disabled={updateStatus.isPending}
                className="rounded-xl border border-sage-300 bg-sage-50 px-3 py-2 text-xs font-bold text-ink-800 hover:bg-sage-100 dark:border-ink-700 dark:bg-ink-800 dark:text-background"
              >
                ✓ Dismiss Flag
              </button>
              <button
                type="button"
                onClick={() => handleResolve("resolved", "none")}
                disabled={updateStatus.isPending}
                className="rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                {updateStatus.isPending ? "Saving..." : "Resolve (Keep)"}
              </button>
            </div>
            <div className="mt-3 text-center">
              <button
                type="button"
                onClick={() => setActiveReportForResolution(null)}
                className="text-xs text-ink-500 hover:underline"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
