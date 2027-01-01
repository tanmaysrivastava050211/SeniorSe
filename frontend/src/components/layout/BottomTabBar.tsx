import { NavLink } from "react-router-dom";
import { Home, ShoppingBag, PlusCircle, Package, User } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

const tabs = [
  { to: "/marketplace", label: "Home", icon: Home, end: true },
  { to: "/browse", label: "Browse", icon: ShoppingBag, end: false },
  { to: "/sell", label: "Sell", icon: PlusCircle, end: false },
  { to: "/orders", label: "Orders", icon: Package, end: false },
  { to: "/settings", label: "Account", icon: User, end: false },
];

export function BottomTabBar() {
  const user = useAuthStore((s) => s.user);
  if (!user) return null;

  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-sage-200 bg-background/95 backdrop-blur md:hidden dark:border-ink-700 dark:bg-ink-900/95"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5 items-center px-1 py-1.5">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[11px] font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary ${
                  isActive
                    ? "text-primary font-semibold dark:text-primary-300"
                    : "text-ink-500 hover:text-ink dark:text-background-400 dark:hover:text-background"
                }`
              }
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
