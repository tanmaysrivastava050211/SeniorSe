/**
 * Reduced-motion & low-end device check for 3D scenes (README Section 9).
 */
import { useEffect, useState } from "react";

export function useReducedMotion(): boolean {
  const [shouldReduce, setShouldReduce] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) {
      return;
    }
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isLowEnd =
      typeof navigator !== "undefined" &&
      navigator.hardwareConcurrency <= 4 &&
      window.innerWidth < 768;

    setShouldReduce(mediaQuery.matches || isLowEnd);

    const listener = (event: MediaQueryListEvent) => {
      setShouldReduce(event.matches || isLowEnd);
    };
    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, []);

  return shouldReduce;
}
