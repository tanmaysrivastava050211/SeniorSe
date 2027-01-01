import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "@/components/home/home.css";
import { HomeNavbar } from "@/components/home/Navbar";
import { SceneCanvas } from "@/components/home/SceneCanvas";
import { TrustedSection } from "@/components/home/TrustedSection";
import { HowItWorksSection } from "@/components/home/HowItWorksSection";
import { AboutSection } from "@/components/home/AboutSection";
import { HomeFooter } from "@/components/home/Footer";
import { ContactModal, type ContactModalTab } from "@/components/home/ContactModal";
import { LegalModal, type LegalDoc } from "@/components/home/LegalModal";
import { INITIAL_REVIEWS } from "@/components/home/reviewsData";

export function Home() {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const scrollProgressRef = useRef(0);
  const [loaded, setLoaded] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [selectedOption, setSelectedOption] = useState<"how-it-works" | "about" | null>(null);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactTab, setContactTab] = useState<ContactModalTab>("contact");
  const [legalDoc, setLegalDoc] = useState<LegalDoc | null>(null);

  useEffect(() => {
    function handleScroll() {
      const heroEl = heroSectionRef.current;
      const heroScrollable = heroEl
        ? Math.max(1, heroEl.offsetHeight - window.innerHeight)
        : Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

      const scrollTop =
        window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      const progress = Math.max(0, Math.min(1, scrollTop / heroScrollable));
      scrollProgressRef.current = progress;
      setScrollPct(Math.round(progress * 100));
    }

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace("#", "");
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [hash]);

  const handleLoaded = useCallback(() => {
    setLoaded(true);
  }, []);

  const handleWaveComplete = useCallback((completed: boolean) => {
    if (!completed) {
      setSelectedOption(null);
    }
  }, []);

  const openContact = useCallback((tab: ContactModalTab = "contact") => {
    setContactTab(tab);
    setContactOpen(true);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleOptionClick = (option: "how-it-works" | "about") => {
    setSelectedOption(option);
    if (option === "how-it-works") {
      document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
    } else {
      document.getElementById("about-seniorse")?.scrollIntoView({ behavior: "smooth" });
    }
  };

  const showSpeechBubble = loaded && scrollPct <= 4;
  const showWavePopup = loaded && scrollPct >= 80;

  return (
    <div className="home-app-shell">
      <HomeNavbar onOpenContact={openContact} />

      <section ref={heroSectionRef} className="hero-scroll-section" aria-label="Campus Gate Intro">
        <div className="hero-sticky-stage">
          <img
            src="/college-gate.png"
            alt="College Gate"
            className="gate-backdrop"
            style={{
              transform: `scale(${1 + (scrollPct / 100) * 0.035})`,
            }}
          />
          <div className="gate-vignette" />
          <SceneCanvas
            scrollProgressRef={scrollProgressRef}
            onLoaded={handleLoaded}
            onWaveComplete={handleWaveComplete}
          />

          <div className={`character-bubble ${showSpeechBubble ? "visible" : ""}`}>
            <span>Hey! Scroll down to step inside campus 👋</span>
            <div className="bubble-tail" />
          </div>

          <div
            className={`wave-popup ${showWavePopup ? "visible" : ""}`}
            role="dialog"
            aria-label="Welcome options"
          >
            <div className="wave-popup-header">
              <span className="wave-popup-badge">SeniorSe</span>
              <h2 className="wave-popup-title">Welcome to Campus! 👋</h2>
              <p className="wave-popup-sub">What would you like to explore first?</p>
            </div>
            <div className="wave-popup-actions">
              <button
                type="button"
                className={`wave-option-btn primary ${selectedOption === "how-it-works" ? "selected" : ""}`}
                onClick={() => handleOptionClick("how-it-works")}
              >
                <span>1. How it works</span>
                <span className="wave-option-arrow">→</span>
              </button>
              <button
                type="button"
                className={`wave-option-btn secondary ${selectedOption === "about" ? "selected" : ""}`}
                onClick={() => handleOptionClick("about")}
              >
                <span>2. About</span>
                <span className="wave-option-arrow">→</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            className={`replay-btn ${scrollPct < 80 ? "hidden" : ""}`}
            onClick={scrollToTop}
          >
            ↑ Back to Start
          </button>
        </div>
      </section>

      <main className="page-sections">
        <TrustedSection reviews={INITIAL_REVIEWS} />
        <HowItWorksSection onApplyAmbassador={() => openContact("ambassador")} />
        <AboutSection onLearnMore={() => navigate("/help")} />
      </main>

      <HomeFooter onOpenContact={openContact} onOpenLegal={setLegalDoc} />

      <ContactModal
        isOpen={contactOpen}
        initialTab={contactTab}
        onClose={() => setContactOpen(false)}
      />

      <LegalModal doc={legalDoc} onClose={() => setLegalDoc(null)} />

      {!loaded && (
        <div className="loading-overlay">
          <div className="spinner" />
          <span>Loading campus scene &amp; character animations…</span>
        </div>
      )}
    </div>
  );
}
