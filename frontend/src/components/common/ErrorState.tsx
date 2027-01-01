interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({
  message = "Something went wrong while loading this data.",
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-accent-200 bg-accent-50 p-8 text-center dark:border-accent-800 dark:bg-ink-800"
    >
      <p className="text-sm font-medium text-accent-700 dark:text-accent-200">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 rounded-xl bg-accent px-4 py-2 text-xs font-semibold text-background hover:bg-accent-700"
        >
          Try again
        </button>
      )}
    </div>
  );
}
