import { useEffect } from "react";
import { Link } from "react-router-dom";
import "./chrome.css";

export type LegalDoc = "privacy" | "terms";

interface LegalModalProps {
  doc: LegalDoc | null;
  onClose: () => void;
}

export function LegalModal({ doc, onClose }: LegalModalProps) {
  useEffect(() => {
    if (!doc) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [doc, onClose]);

  if (!doc) return null;

  const isPrivacy = doc === "privacy";

  return (
    <div
      className="seniorse-chrome home-modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="home-modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="legal-modal-title"
      >
        <div className="home-modal-header">
          <div>
            <span className="section-eyebrow" style={{ marginBottom: 6 }}>
              SeniorSe Policies
            </span>
            <h2 id="legal-modal-title" className="home-modal-title">
              {isPrivacy ? "Privacy Policy" : "Terms of Use"}
            </h2>
          </div>
          <button
            type="button"
            className="home-modal-close"
            aria-label="Close dialog"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        {isPrivacy ? (
          <div className="how-steps-list">
            <div className="how-step-item" style={{ flexDirection: "column", gap: 4 }}>
              <span className="home-form-label">College &amp; Identity Verification</span>
              <span className="how-step-text" style={{ paddingTop: 0 }}>
                We collect your selected college, matching official institutional email, and
                10-digit mobile number to verify enrollment and keep each marketplace isolated to
                its own campus. Every account receives an internal unique ID for safety auditing.
              </span>
            </div>
            <div className="how-step-item" style={{ flexDirection: "column", gap: 4 }}>
              <span className="home-form-label">Zero Contact Exposure</span>
              <span className="how-step-text" style={{ paddingTop: 0 }}>
                Personal email addresses, mobile numbers, and unique account IDs are never shown
                publicly to buyers or sellers. Only authorized admins can access them for
                verification, moderation, and dispute resolution.
              </span>
            </div>
            <div className="how-step-item" style={{ flexDirection: "column", gap: 4 }}>
              <span className="home-form-label">Escrow, Security &amp; Account Deletion</span>
              <span className="how-step-text" style={{ paddingTop: 0 }}>
                Session refresh cookies are stored securely as HTTP-only cookies. You can delete
                your account anytime from Profile → Delete Account once active or disputed orders
                are resolved; your personal details, email, and mobile number are permanently
                removed/anonymized.
              </span>
            </div>
          </div>
        ) : (
          <div className="how-steps-list">
            <div className="how-step-item" style={{ flexDirection: "column", gap: 4 }}>
              <span className="home-form-label">Eligibility &amp; Account Rules</span>
              <span className="how-step-text" style={{ paddingTop: 0 }}>
                Only verified students may register using their own matching college email and
                10-digit mobile number (one account each). Each account receives an admin-only
                unique ID for security and dispute auditing.
              </span>
            </div>
            <div className="how-step-item" style={{ flexDirection: "column", gap: 4 }}>
              <span className="home-form-label">Escrow &amp; Handover Code</span>
              <span className="how-step-text" style={{ paddingTop: 0 }}>
                Buyers must inspect items in person before sharing their 6-digit handover code.
                Funds remain held in escrow until handover verification completes.
              </span>
            </div>
            <div className="how-step-item" style={{ flexDirection: "column", gap: 4 }}>
              <span className="home-form-label">Accurate Listings &amp; Disputes</span>
              <span className="how-step-text" style={{ paddingTop: 0 }}>
                Sellers must describe item condition honestly with real photos. Disputes raised
                before sharing the handover code are reviewed by campus moderators.
              </span>
            </div>
          </div>
        )}

        <div className="home-modal-actions">
          <button type="button" className="how-action-btn primary" onClick={onClose}>
            Got it
          </button>
          <Link
            to={isPrivacy ? "/privacy-policy" : "/terms"}
            className="how-action-btn subtle"
            style={{ textDecoration: "none" }}
            onClick={onClose}
          >
            Read Full Page →
          </Link>
        </div>
      </div>
    </div>
  );
}
