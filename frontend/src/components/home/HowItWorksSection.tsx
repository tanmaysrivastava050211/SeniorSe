import { useNavigate } from "react-router-dom";

const AMBASSADOR_STEPS = [
  "Click on Contact Us.",
  "Click on Become Student Ambassador.",
  "Fill the necessary details and submit the application.",
  "After verification, you will get your login details.",
];

const STUDENT_STEPS = [
  "Click Login.",
  "Create your account with your College Email ID.",
  "Login with your credentials.",
];

interface HowItWorksSectionProps {
  onApplyAmbassador: () => void;
}

export function HowItWorksSection({ onApplyAmbassador }: HowItWorksSectionProps) {
  const navigate = useNavigate();

  return (
    <section id="how-it-works" className="how-section" aria-labelledby="how-heading">
      <div className="section-container">
        <div className="section-header">
          <span className="section-eyebrow">Getting Started</span>
          <h2 id="how-heading" className="section-title">
            How It Works
          </h2>
          <p className="section-subtitle">
            Verify your campus identity in minutes—whether you are leading as a College
            Ambassador or joining as a Student.
          </p>
        </div>

        <div className="how-grid">
          <article className="how-card ambassador-card">
            <div className="how-card-header">
              <span className="how-card-number">01</span>
              <div>
                <span className="how-card-tag ambassador">Campus Leadership</span>
                <h3 className="how-card-title">For College Ambassador</h3>
              </div>
            </div>

            <ol className="how-steps-list">
              {AMBASSADOR_STEPS.map((step, index) => (
                <li key={index} className="how-step-item">
                  <span className="how-step-index">{index + 1}</span>
                  <span className="how-step-text">{step}</span>
                </li>
              ))}
            </ol>

            <div className="how-card-actions">
              <button
                type="button"
                className="how-action-btn accent"
                onClick={onApplyAmbassador}
              >
                <span>Become Student Ambassador</span>
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </article>

          <article className="how-card student-card">
            <div className="how-card-header">
              <span className="how-card-number">02</span>
              <div>
                <span className="how-card-tag student">Verified Access</span>
                <h3 className="how-card-title">For Student</h3>
              </div>
            </div>

            <ol className="how-steps-list">
              {STUDENT_STEPS.map((step, index) => (
                <li key={index} className="how-step-item">
                  <span className="how-step-index">{index + 1}</span>
                  <span className="how-step-text">{step}</span>
                </li>
              ))}
            </ol>

            <div className="how-card-actions">
              <button
                type="button"
                className="how-action-btn primary"
                onClick={() => navigate("/login")}
              >
                <span>Go to Login</span>
                <span aria-hidden="true">→</span>
              </button>
              <button
                type="button"
                className="how-action-btn subtle"
                onClick={() => navigate("/register")}
              >
                <span>Create Account</span>
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
