import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";

type NavId = "home" | "about" | "contact";

const NAV_ITEMS: { id: NavId; label: string }[] = [
  { id: "home", label: "Home" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact Us" },
];

interface HomeNavbarProps {
  onOpenContact: (tab?: "contact" | "ambassador") => void;
}

export function HomeNavbar({ onOpenContact }: HomeNavbarProps) {
  const navigate = useNavigate();
  const { isDarkMode, toggleDarkMode } = useUIStore();
  const { user } = useAuthStore();
  const [activeTab, setActiveTab] = useState<NavId>("home");
  const [menuOpen, setMenuOpen] = useState(false);

  const handleNavClick = (id: NavId) => {
    setActiveTab(id);
    setMenuOpen(false);
    if (id === "home") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else if (id === "about") {
      document.getElementById("about-seniorse")?.scrollIntoView({ behavior: "smooth" });
    } else if (id === "contact") {
      onOpenContact("contact");
    }
  };

  const handleAuthAction = () => {
    setMenuOpen(false);
    navigate(user ? "/marketplace" : "/login");
  };

  return (
    <header className="navbar-wrapper">
      <nav className="navbar-glass" aria-label="Primary Navigation">
        <a
          href="#home"
          className="navbar-brand"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick("home");
          }}
        >
          <img src="/logo.png" alt="SeniorSe Logo" className="navbar-logo" />
          <span className="navbar-brand-name">SeniorSe</span>
        </a>

        <div className="navbar-links">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`navbar-link ${activeTab === item.id ? "active" : ""}`}
              onClick={() => handleNavClick(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="navbar-actions">
          <button
            type="button"
            className="theme-toggle-btn"
            onClick={toggleDarkMode}
            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            title={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {isDarkMode ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
          </button>
          <button type="button" className="navbar-login-btn" onClick={handleAuthAction}>
            {user ? "Open Store" : "Login"}
          </button>
          <button
            type="button"
            className={`navbar-toggle ${menuOpen ? "open" : ""}`}
            aria-label="Toggle navigation menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="navbar-mobile-drawer">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`navbar-mobile-link ${activeTab === item.id ? "active" : ""}`}
              onClick={() => handleNavClick(item.id)}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            className="navbar-mobile-link"
            onClick={handleAuthAction}
          >
            {user ? "Open Store" : "Login"}
          </button>
        </div>
      )}
    </header>
  );
}
