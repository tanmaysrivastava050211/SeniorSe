const BENEFITS = [
  {
    id: "fair-prices",
    icon: "₹",
    title: "Fair, affordable prices",
    description:
      "Items are pre-owned but well used, so you save money without compromising on what you need.",
  },
  {
    id: "verified-students",
    icon: "✓",
    title: "Verified students only",
    description:
      "Access is limited to students of the college, who sign in with their college ID. You always deal with someone from your own campus.",
  },
  {
    id: "escrow-payments",
    icon: "🛡️",
    title: "Escrow-protected payments",
    description:
      "Your payment is held securely until the item is verified and handed over, so both buyer and seller can trade with confidence.",
  },
];

interface AboutSectionProps {
  onLearnMore: () => void;
}

export function AboutSection({ onLearnMore }: AboutSectionProps) {
  return (
    <section id="about-seniorse" className="about-section" aria-labelledby="about-heading">
      <div className="section-container">
        <div className="about-shell">
          <div className="about-intro">
            <span className="section-eyebrow">About SeniorSe</span>
            <h2 id="about-heading" className="about-headline">
              Pre-owned essentials, straight from the seniors.
            </h2>
            <p className="about-subheading">
              SeniorSe is a campus marketplace built for the students of IMS Engineering College,
              Ghaziabad, where juniors buy the things graduating seniors leave behind.
            </p>
            <p className="about-body">
              Every year, graduating seniors have coolers, mattresses and other useful items they
              can&apos;t carry home, while juniors look for the same things at a fair price.
              SeniorSe brings the two together in one place. Seniors find a buyer on their own
              campus, and juniors get good-quality items at a lower cost. The name says it all:
              Senior Se, meaning &ldquo;from the seniors.&rdquo;
            </p>
          </div>

          <div className="about-benefits-grid">
            {BENEFITS.map((item) => (
              <article key={item.id} className="about-benefit-card">
                <div className="about-benefit-icon" aria-hidden="true">
                  {item.icon}
                </div>
                <h3 className="about-benefit-title">{item.title}</h3>
                <p className="about-benefit-desc">{item.description}</p>
              </article>
            ))}
          </div>

          <div className="about-footer-band">
            <div className="about-notes">
              <p className="about-supporting">
                Our Student Ambassador mobile app helps coordinate handovers and keeps the process
                smooth on campus.
              </p>
              <div className="about-launch-pill">
                <span className="about-launch-dot" />
                <span>Launching soon at IMS Engineering College, Ghaziabad.</span>
              </div>
            </div>

            <button type="button" className="about-cta-btn" onClick={onLearnMore}>
              <span>Learn more about us</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
