import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useUIStore } from "@/store/uiStore";
import "./chrome.css";

export type ContactModalTab = "contact" | "ambassador";

interface ContactModalProps {
  isOpen: boolean;
  initialTab: ContactModalTab;
  onClose: () => void;
}

interface AmbassadorFormState {
  fullName: string;
  collegeEmail: string;
  collegeName: string;
  courseYear: string;
  motivation: string;
}

const EMPTY_FORM: AmbassadorFormState = {
  fullName: "",
  collegeEmail: "",
  collegeName: "",
  courseYear: "",
  motivation: "",
};

export function ContactModal({ isOpen, initialTab, onClose }: ContactModalProps) {
  const navigate = useNavigate();
  const addToast = useUIStore((s) => s.addToast);
  const [activeTab, setActiveTab] = useState<ContactModalTab>(initialTab);
  const [form, setForm] = useState<AmbassadorFormState>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setError(null);
      setSubmitted(false);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleTabChange = (tab: ContactModalTab) => {
    setActiveTab(tab);
    setError(null);
    setSubmitted(false);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const fullName = form.fullName.trim();
    const collegeEmail = form.collegeEmail.trim();
    const collegeName = form.collegeName.trim();
    const courseYear = form.courseYear.trim();

    if (!fullName || !collegeEmail || !collegeName || !courseYear) {
      setError("Please fill in your name, college email, institute, and course/year.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(collegeEmail)) {
      setError("Please enter a valid college email address.");
      return;
    }

    setError(null);
    setSubmitted(true);
    addToast({
      title: "Ambassador application prepared!",
      description: "Send the pre-filled email copy to complete campus verification.",
      variant: "success",
    });
  };

  const mailtoSubject = encodeURIComponent(
    `SeniorSe Student Ambassador Application — ${form.collegeName.trim()}`
  );
  const mailtoBody = encodeURIComponent(
    [
      `Full Name: ${form.fullName.trim()}`,
      `College Email: ${form.collegeEmail.trim()}`,
      `Institute: ${form.collegeName.trim()}`,
      `Course & Year: ${form.courseYear.trim()}`,
      form.motivation.trim() ? `Why I want to lead: ${form.motivation.trim()}` : "",
    ]
      .filter(Boolean)
      .join("\n")
  );
  const mailtoHref = `mailto:support@seniorse.in?subject=${mailtoSubject}&body=${mailtoBody}`;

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
        aria-labelledby="contact-modal-title"
      >
        <div className="home-modal-header">
          <div>
            <span className="section-eyebrow" style={{ marginBottom: 6 }}>
              {activeTab === "contact" ? "Support & Reach Out" : "Campus Leadership"}
            </span>
            <h2 id="contact-modal-title" className="home-modal-title">
              {activeTab === "contact" ? "Contact SeniorSe" : "Become Student Ambassador"}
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

        <div className="home-modal-tabs" role="tablist" aria-label="Contact options">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "contact"}
            className={`home-modal-tab ${activeTab === "contact" ? "active" : ""}`}
            onClick={() => handleTabChange("contact")}
          >
            Contact Us
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ambassador"}
            className={`home-modal-tab ${activeTab === "ambassador" ? "active" : ""}`}
            onClick={() => handleTabChange("ambassador")}
          >
            Become Student Ambassador
          </button>
        </div>

        {activeTab === "contact" ? (
          <div>
            <p className="about-body" style={{ marginBottom: 18 }}>
              Have a question about campus verification, escrow protection, or bringing SeniorSe to
              your college? Reach our team directly or apply as a Student Ambassador.
            </p>

            <div className="how-steps-list" style={{ marginBottom: 20 }}>
              <div className="how-step-item" style={{ flexDirection: "column", gap: 4 }}>
                <span className="home-form-label">Email Support</span>
                <a
                  href="mailto:support@seniorse.in"
                  className="footer-contact-value"
                  style={{ color: "var(--primary-fg)", fontWeight: 700 }}
                >
                  support@seniorse.in
                </a>
              </div>
              <div className="how-step-item" style={{ flexDirection: "column", gap: 4 }}>
                <span className="home-form-label">Campus Location</span>
                <span className="how-step-text" style={{ paddingTop: 0 }}>
                  IMS Engineering College, NH-09, Ghaziabad
                </span>
              </div>
            </div>

            <div className="home-modal-actions">
              <button
                type="button"
                className="how-action-btn accent"
                onClick={() => handleTabChange("ambassador")}
              >
                <span>Become Student Ambassador</span>
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                className="how-action-btn subtle"
                onClick={() => {
                  onClose();
                  navigate("/help");
                }}
              >
                <span>Visit Help &amp; Safety</span>
              </button>
            </div>
          </div>
        ) : submitted ? (
          <div>
            <div className="how-step-item" style={{ flexDirection: "column", gap: 8 }}>
              <strong style={{ fontSize: 16, color: "var(--primary-fg)" }}>
                Ready to send your application!
              </strong>
              <p className="about-body">
                Thanks, <strong>{form.fullName}</strong>. Your Student Ambassador details for{" "}
                <strong>{form.collegeName}</strong> are ready. Click below to send them to{" "}
                <strong>support@seniorse.in</strong> from your email client — after verification,
                you will receive your login credentials.
              </p>
            </div>

            <div className="home-modal-actions">
              <a
                href={mailtoHref}
                className="how-action-btn accent"
                style={{ textDecoration: "none" }}
              >
                <span>Send Application via Email</span>
                <span aria-hidden="true">→</span>
              </a>
              <button
                type="button"
                className="how-action-btn subtle"
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setSubmitted(false);
                }}
              >
                Edit Details
              </button>
              <button type="button" className="how-action-btn primary" onClick={onClose}>
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="home-form-field">
              <label htmlFor="amb-name" className="home-form-label">
                Full Name *
              </label>
              <input
                id="amb-name"
                type="text"
                className="home-form-input"
                placeholder="e.g. Rohan Verma"
                value={form.fullName}
                onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
              />
            </div>

            <div className="home-form-field">
              <label htmlFor="amb-email" className="home-form-label">
                College Email ID *
              </label>
              <input
                id="amb-email"
                type="email"
                className="home-form-input"
                placeholder="e.g. you@imsec.ac.in"
                value={form.collegeEmail}
                onChange={(e) => setForm((prev) => ({ ...prev, collegeEmail: e.target.value }))}
              />
            </div>

            <div className="home-form-field">
              <label htmlFor="amb-college" className="home-form-label">
                College / Institute Name *
              </label>
              <input
                id="amb-college"
                type="text"
                className="home-form-input"
                placeholder="e.g. IMS Engineering College, Ghaziabad"
                value={form.collegeName}
                onChange={(e) => setForm((prev) => ({ ...prev, collegeName: e.target.value }))}
              />
            </div>

            <div className="home-form-field">
              <label htmlFor="amb-course" className="home-form-label">
                Course &amp; Year *
              </label>
              <input
                id="amb-course"
                type="text"
                className="home-form-input"
                placeholder="e.g. B.Tech CSE, 3rd Year"
                value={form.courseYear}
                onChange={(e) => setForm((prev) => ({ ...prev, courseYear: e.target.value }))}
              />
            </div>

            <div className="home-form-field">
              <label htmlFor="amb-motivation" className="home-form-label">
                Why do you want to lead SeniorSe on your campus? (Optional)
              </label>
              <textarea
                id="amb-motivation"
                rows={3}
                className="home-form-textarea"
                placeholder="Share how you can help coordinate safe student handovers..."
                value={form.motivation}
                onChange={(e) => setForm((prev) => ({ ...prev, motivation: e.target.value }))}
              />
            </div>

            {error && (
              <p className="home-form-error" role="alert">
                {error}
              </p>
            )}

            <div className="home-modal-actions">
              <button type="submit" className="how-action-btn accent">
                <span>Submit Application</span>
                <span aria-hidden="true">→</span>
              </button>
              <button type="button" className="how-action-btn subtle" onClick={onClose}>
                Cancel
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
