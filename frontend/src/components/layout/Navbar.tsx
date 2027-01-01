import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  PlusCircle,
  Package,
  Heart,
  Moon,
  Sun,
  ShieldCheck,
  LogOut,
  User as UserIcon,
} from "lucide-react";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import { api } from "@/lib/api";

export function Navbar() {
  const { isDarkMode, toggleDarkMode } = useUIStore();
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout/");
    } catch {
      // Ignore network errors on logout and clear local session
    } finally {
      clearAuth();
      navigate("/login");
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-sage-200 bg-background/95 backdrop-blur dark:border-ink-700 dark:bg-ink-900/95">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to={user ? "/marketplace" : "/"}
          className="flex items-center gap-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
        >
          <img
            src="/logo.png"
            alt="SeniorSe Logo"
            className="h-9 w-9 rounded-xl border border-sage-200 bg-background object-cover p-0.5 shadow-sm dark:border-ink-700"
          />
          <div className="flex flex-col">
            <span className="font-display text-lg font-bold tracking-tight text-ink dark:text-background">
              SeniorSe
            </span>
            <span className="flex items-center gap-1 text-[11px] font-medium text-sage-700 dark:text-sage-300">
              <ShieldCheck className="h-3 w-3 text-primary" />
              {user?.college ? user.college.name : "Verified Campus Only"}
            </span>
          </div>
        </Link>

        {user && (
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-6 md:flex"
          >
            <NavLink
              to="/browse"
              className={({ isActive }) =>
                `flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "text-primary font-semibold dark:text-primary-300"
                    : "text-ink-600 hover:text-primary dark:text-background-300"
                }`
              }
            >
              <ShoppingBag className="h-4 w-4" />
              Browse Store
            </NavLink>
            <NavLink
              to="/sell"
              className={({ isActive }) =>
                `flex items-center gap-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "text-primary font-semibold dark:text-primary-300"
                    : "text-ink-600 hover:text-primary dark:text-background-300"
                }`
              }
            >
              <PlusCircle className="h-4 w-4" />
              Sell Item
            </NavLink>
            {user.role !== "admin" ? (
              <>
                <NavLink
                  to="/wishlist"
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "text-primary font-semibold dark:text-primary-300"
                        : "text-ink-600 hover:text-primary dark:text-background-300"
                    }`
                  }
                >
                  <Heart className="h-4 w-4" />
                  Wishlist
                </NavLink>
                <NavLink
                  to="/orders"
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 text-sm font-medium transition-colors ${
                      isActive
                        ? "text-primary font-semibold dark:text-primary-300"
                        : "text-ink-600 hover:text-primary dark:text-background-300"
                    }`
                  }
                >
                  <Package className="h-4 w-4" />
                  Orders
                </NavLink>
              </>
            ) : (
              <NavLink
                to="/admin-dashboard?tab=orders"
                className={({ isActive }) =>
                  `flex items-center gap-1.5 text-sm font-semibold transition-colors ${
                    isActive
                      ? "text-primary font-bold dark:text-primary-300"
                      : "text-ink-700 hover:text-primary dark:text-background-200"
                  }`
                }
              >
                <Package className="h-4 w-4 text-primary" />
                Campus Orders
              </NavLink>
            )}
            {(user.role === "moderator" || user.role === "admin") && (
              <NavLink
                to="/moderation"
                className={({ isActive }) =>
                  `flex items-center gap-1.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "text-primary font-semibold dark:text-primary-300"
                      : "text-ink-600 hover:text-primary dark:text-background-300"
                  }`
                }
              >
                <ShieldCheck className="h-4 w-4" />
                Moderation
              </NavLink>
            )}
            {user.role === "admin" && (
              <NavLink
                to="/admin-dashboard"
                className={({ isActive }) =>
                  `flex items-center gap-1.5 text-sm font-bold transition-colors ${
                    isActive
                      ? "text-accent-600 dark:text-accent-400"
                      : "text-accent-700 hover:text-accent-800 dark:text-accent-300"
                  }`
                }
              >
                <ShieldCheck className="h-4 w-4 text-accent-600 dark:text-accent-400" />
                Admin Console
              </NavLink>
            )}
          </nav>
        )}

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={
              isDarkMode ? "Switch to light mode" : "Switch to dark mode"
            }
            className="rounded-xl border border-sage-200 p-2 text-ink-700 transition-colors hover:bg-sage-100 focus:outline-none focus:ring-2 focus:ring-primary dark:border-ink-700 dark:text-background-200 dark:hover:bg-ink-800"
          >
            {isDarkMode ? (
              <Sun className="h-4 w-4 text-accent-300" />
            ) : (
              <Moon className="h-4 w-4 text-primary" />
            )}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to={`/profile/${user.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-background transition hover:bg-primary-700 sm:text-sm"
              >
                <UserIcon className="h-3.5 w-3.5" />
                <span className="max-w-[120px] truncate">{user.full_name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="Log out"
                className="rounded-xl border border-sage-200 p-2 text-ink-600 transition hover:bg-accent-50 hover:text-accent dark:border-ink-700 dark:text-background-300"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="rounded-xl px-3 py-2 text-xs font-semibold text-primary transition hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-ink-800 sm:text-sm"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-background shadow-sm transition hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-primary-500 sm:text-sm"
              >
                Verify College ID
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
