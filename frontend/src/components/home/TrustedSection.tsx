import type { HomeReview } from "./reviewsData";

interface TrustedSectionProps {
  reviews: HomeReview[];
}

export function TrustedSection({ reviews }: TrustedSectionProps) {
  const trackItems = [...reviews, ...reviews];

  return (
    <section className="trusted-section" aria-labelledby="trusted-heading">
      <div className="section-container">
        <div className="section-header">
          <span className="section-eyebrow">Campus Community</span>
          <h2 id="trusted-heading" className="section-title">
            Trusted By Many Institutes And Students
          </h2>
          <p className="section-subtitle">
            Verified colleges and Student Ambassadors building a safer, smarter campus
            exchange across India.
          </p>
        </div>
      </div>

      <div className="marquee-viewport" role="region" aria-label="Institute and Student Reviews">
        <div className="marquee-track">
          {trackItems.map((review, idx) => (
            <article
              key={`${review.id}-${idx}`}
              className="review-card"
              aria-hidden={idx >= reviews.length}
            >
              <div className="review-card-top">
                <div className="review-avatar">{review.initials}</div>
                <div className="review-author-meta">
                  <h3 className="review-author">{review.author}</h3>
                  <p className="review-role">{review.role}</p>
                </div>
                <span
                  className={`review-badge ${
                    review.badge === "College Partner" ? "college" : "ambassador"
                  }`}
                >
                  {review.badge}
                </span>
              </div>

              <p className="review-quote">“{review.quote}”</p>

              <div className="review-card-footer">
                <span className="review-institute">{review.institute}</span>
                <span className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                  {"★".repeat(review.rating)}
                </span>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
