import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "@/store/authStore";
import { useAuthBootstrap } from "@/hooks/useAuth";

interface ProtectedRouteProps {
  children: ReactNode;
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  useAuthBootstrap();
  const { user, accessToken, isInitialized } = useAuthStore();
  const location = useLocation();

  if (!isInitialized) {
    return (
      <div
        role="status"
        aria-label="Verifying campus session"
        className="mx-auto max-w-md space-y-3 py-12"
      >
        <div className="h-6 w-48 animate-pulse rounded-xl bg-sage-200 dark:bg-ink-700" />
        <div className="h-24 w-full animate-pulse rounded-2xl bg-sage-100 dark:bg-ink-800" />
      </div>
    );
  }

  if (!accessToken || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!user.is_email_verified) {
    return <Navigate to="/verify-otp" replace />;
  }

  return <>{children}</>;
}
