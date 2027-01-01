export default function Footer() {
  const scrollToSection = (id) => {
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="site-footer" aria-label="Site Footer">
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
                  scrollToSection('top');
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
                  <button type="button" onClick={() => scrollToSection('top')}>
                    Home
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('how-it-works')}>
                    How It Works
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('about-seniorse')}>
                    About SeniorSe
                  </button>
                </li>
                <li>
                  <button type="button">Contact Us</button>
                </li>
                <li>
                  <button type="button">Login</button>
                </li>
              </ul>
            </div>

            {/* 3. For Campus */}
            <div className="footer-col">
              <h3 className="footer-col-title">For Campus</h3>
              <ul className="footer-links-list">
                <li>
                  <button type="button" onClick={() => scrollToSection('how-it-works')}>
                    Become a Student Ambassador
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('about-seniorse')}>
                    College Email Verification
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('about-seniorse')}>
                    Escrow Protection
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollToSection('about-seniorse')}>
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
                <a href="#instagram" onClick={(e) => e.preventDefault()} className="footer-social-pill">
                  Instagram
                </a>
                <a href="#linkedin" onClick={(e) => e.preventDefault()} className="footer-social-pill">
                  LinkedIn
                </a>
                <a href="#whatsapp" onClick={(e) => e.preventDefault()} className="footer-social-pill">
                  WhatsApp
                </a>
              </div>
            </div>
          </div>

          <div className="footer-bottom-bar">
            <p className="footer-copyright">© 2026 SeniorSe. All rights reserved.</p>
            <div className="footer-legal-links">
              <a href="#privacy" onClick={(e) => e.preventDefault()}>
                Privacy Policy
              </a>
              <span aria-hidden="true">·</span>
              <a href="#terms" onClick={(e) => e.preventDefault()}>
                Terms of Use
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
