interface EmptyStateProps {
  title: string;
  description: string;
}

export function EmptyState({ title, description }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-sage-200 bg-background-50 p-8 text-center shadow-sm dark:border-ink-700 dark:bg-ink-800">
      <h3 className="font-display text-lg font-semibold text-ink dark:text-background">
        {title}
      </h3>
      <p className="mt-1 max-w-sm text-sm text-ink-600 dark:text-background-300">
        {description}
      </p>
    </div>
  );
}
