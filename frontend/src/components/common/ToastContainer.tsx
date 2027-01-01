import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { useUIStore } from "../../store/uiStore";

export function ToastContainer() {
  const toasts = useUIStore((s) => s.toasts);
  const removeToast = useUIStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed bottom-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 md:bottom-6"
    >
      {toasts.map((toast) => {
        const isError = toast.variant === "error";
        const isSuccess = toast.variant === "success";

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-lg backdrop-blur transition ${
              isError
                ? "border-accent-300 bg-background text-ink dark:border-accent-600 dark:bg-ink-900 dark:text-background"
                : isSuccess
                  ? "border-primary-300 bg-background text-ink dark:border-primary-600 dark:bg-ink-900 dark:text-background"
                  : "border-sage-300 bg-background text-ink dark:border-ink-700 dark:bg-ink-900 dark:text-background"
            }`}
          >
            <div className="mt-0.5 shrink-0">
              {isError ? (
                <AlertCircle className="h-5 w-5 text-accent" />
              ) : isSuccess ? (
                <CheckCircle2 className="h-5 w-5 text-primary" />
              ) : (
                <Info className="h-5 w-5 text-sage-600" />
              )}
            </div>
            <div className="flex-1 text-xs">
              <p className="font-semibold text-ink dark:text-background">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-ink-600 dark:text-sage-300">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-ink-500 hover:bg-sage-100 hover:text-ink dark:text-sage-300 dark:hover:bg-ink-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
