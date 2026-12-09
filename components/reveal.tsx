'use client';
import { useEffect } from 'react';

/**
 * Fades sections marked with `data-reveal` in as they scroll into view.
 * Content stays visible without JavaScript and for people who prefer reduced motion:
 * the hidden start state only applies once this component has added `rv` to <html>.
 */
export default function Reveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    // Anything already on screen is shown at once so the first paint never flashes.
    const vh = window.innerHeight;
    els.forEach(el => { if (el.getBoundingClientRect().top < vh) el.classList.add('is-in'); else io.observe(el); });
    document.documentElement.classList.add('rv');
    return () => io.disconnect();
  }, []);
  return null;
}
