import { useLocation, useNavigate } from "react-router-dom";
import { useUIStore } from "@/store/uiStore";
import { useAuthStore } from "@/store/authStore";
import "./chrome.css";

interface HomeFooterProps {
  onOpenContact: (tab?: "contact" | "ambassador") => void;
  onOpenLegal: (doc: "privacy" | "terms") => void;
  hasMobileTabBar?: boolean;
}

export function HomeFooter({
  onOpenContact,
  onOpenLegal,
  hasMobileTabBar = false,
}: HomeFooterProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const addToast = useUIStore((s) => s.addToast);
  const user = useAuthStore((s) => s.user);

  const scrollToSection = (id: string) => {
    if (id === "top") {
      if (pathname !== "/") {
        navigate("/");
        return;
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (pathname !== "/") {
      navigate(`/#${id}`);
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSocialClick = (platform: string) => {
    addToast({
      title: `SeniorSe on ${platform}`,
      description: `Official ${platform} handle coming soon. Reach us anytime at support@seniorse.in.`,
      variant: "info",
    });
  };

  return (
    <footer
      className={`seniorse-chrome site-footer${hasMobileTabBar ? " has-mobile-tabbar" : ""}`}
      aria-label="Site Footer"
    >
      <div className="section-container">
        <div className="footer-glass-shell">
          <div className="footer-grid">
            {/* 1. Brand Column */}
            <div className="footer-brand-col">
              <a
                href="#top"
                className="footer-brand"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection("top");
                }}
              >
                <img src="/logo.png" alt="SeniorSe Logo" className="footer-logo" />
                <span className="footer-brand-name">SeniorSe</span>
              </a>
              <p className="footer-tagline">
                Pre-owned essentials, straight from the seniors. Built for trusted campus-to-campus
                exchange.
              </p>
              <div className="footer-campus-badge">
                <span className="about-launch-dot" />
                <span>IMS Engineering College, Ghaziabad</span>
              </div>
            </div>

            {/* 2. Quick Links */}
            <div className="footer-col">
              <h3 className="footer-col-title">Quick Links</h3>
              <ul className="footer-links-list">
                <li>
                  <button type="button" onClick={() => scrollToSection("top")}>
                    Home
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection("how-it-works")}>
                    How It Works
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection("about-seniorse")}>
                    About SeniorSe
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onOpenContact("contact")}>
                    Contact Us
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate(user ? "/marketplace" : "/login")}>
                    {user ? "Open Store" : "Login"}
                  </button>
                </li>
              </ul>
            </div>

            {/* 3. For Campus */}
            <div className="footer-col">
              <h3 className="footer-col-title">For Campus</h3>
              <ul className="footer-links-list">
                <li>
                  <button type="button" onClick={() => onOpenContact("ambassador")}>
                    Become a Student Ambassador
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate("/register")}>
                    College Email Verification
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate("/help")}>
                    Escrow Protection
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => navigate("/help")}>
                    Campus Safety Guidelines
                  </button>
                </li>
              </ul>
            </div>

            {/* 4. Connect & Support */}
            <div className="footer-col">
              <h3 className="footer-col-title">Connect &amp; Support</h3>
              <ul className="footer-contact-list">
                <li>
                  <span className="footer-contact-label">Email</span>
                  <a href="mailto:support@seniorse.in" className="footer-contact-value">
                    support@seniorse.in
                  </a>
                </li>
                <li>
                  <span className="footer-contact-label">Campus</span>
                  <span className="footer-contact-value">
                    IMS Engineering College, NH-09, Ghaziabad
                  </span>
                </li>
              </ul>

              <div className="footer-socials" aria-label="Social Media">
                <button
                  type="button"
                  className="footer-social-pill"
                  onClick={() => handleSocialClick("Instagram")}
                >
                  Instagram
                </button>
                <button
                  type="button"
                  className="footer-social-pill"
                  onClick={() => handleSocialClick("LinkedIn")}
                >
                  LinkedIn
                </button>
                <button
                  type="button"
                  className="footer-social-pill"
                  onClick={() => handleSocialClick("WhatsApp")}
                >
                  WhatsApp
                </button>
              </div>
            </div>
          </div>

          <div className="footer-bottom-bar">
            <p className="footer-copyright">© 2026 SeniorSe. All rights reserved.</p>
            <div className="footer-legal-links">
              <button type="button" onClick={() => onOpenLegal("privacy")}>
                Privacy Policy
              </button>
              <span aria-hidden="true">·</span>
              <button type="button" onClick={() => onOpenLegal("terms")}>
                Terms of Use
              </button>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
