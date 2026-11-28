"use client";

import { useEffect, useRef } from "react";

// Keep the current page visible in a horizontally scrolling phone tab strip.
// Scroll only this strip, never the page or the user's focused form.
export default function JourneyNav({ active, label, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const nav = ref.current;
    const revealCurrent = () => {
      const current = nav?.querySelector('[aria-current]:not([aria-current="false"])');
      if (!current || nav.scrollWidth <= nav.clientWidth) return;
      const left = current.getBoundingClientRect().left - nav.getBoundingClientRect().left + nav.scrollLeft;
      nav.scrollTo({ left: Math.max(0, left - 8), behavior: "instant" });
    };
    revealCurrent();
    const resize = new ResizeObserver(revealCurrent);
    resize.observe(nav);
    return () => resize.disconnect();
  }, [active]);
  return <nav ref={ref} className="journey-nav" aria-label={label}>{children}</nav>;
}
