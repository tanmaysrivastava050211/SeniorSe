import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './components/Navbar.jsx';
import SceneCanvas from './components/SceneCanvas.jsx';
import TrustedSection from './components/TrustedSection.jsx';
import HowItWorksSection from './components/HowItWorksSection.jsx';
import AboutSection from './components/AboutSection.jsx';
import Footer from './components/Footer.jsx';
import { INITIAL_REVIEWS } from './data/reviewsData.js';

export default function App() {
  const heroSectionRef = useRef(null);
  const scrollProgressRef = useRef(0);
  const [loaded, setLoaded] = useState(false);
  const [scrollPct, setScrollPct] = useState(0);
  const [selectedOption, setSelectedOption] = useState(null);
  const [reviews] = useState(INITIAL_REVIEWS);
  const [theme, setTheme] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem('seniorse-theme') === 'dark' ? 'dark' : 'light';
    }
    return 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    window.localStorage.setItem('seniorse-theme', theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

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
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, []);

  const handleLoaded = useCallback(() => {
    setLoaded(true);
  }, []);

  const handleWaveComplete = useCallback((completed) => {
    if (!completed) {
      setSelectedOption(null);
    }
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOptionClick = (option) => {
    setSelectedOption(option);
    if (option === 'how-it-works') {
      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' });
    } else if (option === 'about') {
      document.getElementById('about-seniorse')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const showSpeechBubble = loaded && scrollPct <= 4;
  const showWavePopup = loaded && scrollPct >= 80;

  return (
    <div className="app-shell">
      <Navbar theme={theme} onToggleTheme={toggleTheme} />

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

          <div className={`character-bubble ${showSpeechBubble ? 'visible' : ''}`}>
            <span>Hey! Scroll down to step inside campus 👋</span>
            <div className="bubble-tail" />
          </div>

          <div
            className={`wave-popup ${showWavePopup ? 'visible' : ''}`}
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
                className={`wave-option-btn primary ${selectedOption === 'how-it-works' ? 'selected' : ''}`}
                onClick={() => handleOptionClick('how-it-works')}
              >
                <span>1. How it works</span>
                <span className="wave-option-arrow">→</span>
              </button>
              <button
                type="button"
                className={`wave-option-btn secondary ${selectedOption === 'about' ? 'selected' : ''}`}
                onClick={() => handleOptionClick('about')}
              >
                <span>2. About</span>
                <span className="wave-option-arrow">→</span>
              </button>
            </div>
          </div>

          <button
            type="button"
            className={`replay-btn ${scrollPct < 80 ? 'hidden' : ''}`}
            onClick={scrollToTop}
          >
            ↑ Back to Start
          </button>
        </div>
      </section>

      <main className="page-sections">
        <TrustedSection reviews={reviews} />
        <HowItWorksSection />
        <AboutSection
          onLearnMore={() =>
            document.getElementById('about-seniorse')?.scrollIntoView({ behavior: 'smooth' })
          }
        />
      </main>

      <Footer />

      {!loaded && (
        <div className="loading-overlay">
          <div className="spinner" />
          <span>Loading campus scene &amp; character animations…</span>
        </div>
      )}
    </div>
  );
}
