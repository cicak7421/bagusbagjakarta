'use client';
import { useEffect } from 'react';

/**
 * Scroll motion for the storefront, mounted once in <StoreShell> (off for checkout, cart and account).
 *
 * - Text blocks fade and rise into place as they scroll into view.
 * - Photos rise and their image settles from a slight zoom.
 * - Repeated items (product cards, steps, FAQ rows) come in one after another.
 * - Numbers marked with `data-countup` count up once.
 * - The hero photo collage (`data-parallax`) drifts a few px with the scroll on desktop.
 *
 * Everything is in the server HTML; the hidden start state only applies after this runs
 * (it adds `rv` to <html>), and whatever is already on screen at load is shown at once,
 * so crawlers, no-JS visitors and the first paint never see an empty page.
 * prefers-reduced-motion turns all of it off.
 */
const TEXT = [
  'main h1', 'main h2', '.bb-eyebrow', '.bb-hero-lead', '.bb-hero-cta', '.bb-hero-facts', '.bb-hero-note',
  '.bb-head p', '.seclabel', '.secsub', '.pagehead-desc', '.howhead p', '.customhead p', '.customhead .checks', '.czcta',
  '.about2-lead', '.about2-cta', '.kontak-lead', '.kontak-facts', '.kontak-text .btn', '.faqhead p', '.ph-lead', '.ph-cta',
  '.bb-cats-more', '.rack-head', '.rack-foot', '.bb-areas p', '.areas-links', '.pdp-desc', '.speccard', '.pricetable-wrap',
  '.sprice-main', '.ctaband-box', '.lp-prose p', '.nf-lead', '.nf-search', '.nf-actions', '.nf-help',
].join(',');
const MEDIA = ['.bb-hero-pic', '.bb-cat-ph', '.about2-brand', '.kontak-card', '.mlfig'].join(',');
const ITEMS = [
  '.pc', '.bb-cat', '.howcard', '.czsteps > li', '.faqlist > details', '.about2-points > li', '.ccard', '.sprice-list > li',
  '.post-card', '.ph-checks > li', '.faqpage-list > details',
].join(',');

const fmt = (n: number) => n.toLocaleString('id-ID');

function countUp(el: HTMLElement) {
  const end = Number(el.dataset.countup);
  if (!Number.isFinite(end) || end <= 0) return;
  const t0 = performance.now(), dur = 900;
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    el.textContent = fmt(Math.round(end * e));
    if (k < 1) requestAnimationFrame(step); else el.textContent = fmt(end);
  };
  requestAnimationFrame(step);
}

export default function Reveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const main = document.querySelector<HTMLElement>('.toko main');
    if (!main) return;

    const tag = (el: Element, kind: string, i = 0) => {
      if (!(el instanceof HTMLElement) || el.dataset.rv || el.closest('[data-rv-skip]')) return;
      el.dataset.rv = kind;
      if (i) el.style.setProperty('--rv-d', `${Math.min(i, 6) * 70}ms`);
    };
    main.querySelectorAll(TEXT).forEach(el => tag(el, 'up'));
    main.querySelectorAll(MEDIA).forEach(el => tag(el, 'media'));
    main.querySelectorAll(ITEMS).forEach(el => {
      const sibs = el.parentElement ? Array.from(el.parentElement.children) : [];
      tag(el, 'up', sibs.indexOf(el) % 8);
    });

    const els = Array.from(main.querySelectorAll<HTMLElement>('[data-rv]'));
    const counters = Array.from(main.querySelectorAll<HTMLElement>('[data-countup]'));
    const vh = window.innerHeight;
    // On screen at load: shown immediately, no hide-then-show flash and no LCP delay.
    els.forEach(el => { if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add('is-in'); });

    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        if (el.dataset.countup) countUp(el); else el.classList.add('is-in');
        io.unobserve(el);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });
    els.forEach(el => { if (!el.classList.contains('is-in')) io.observe(el); });
    counters.forEach(el => io.observe(el));
    document.documentElement.classList.add('rv');

    // Failsafe: if the observer never fires for something already scrolled past, show it.
    const sweep = () => els.forEach(el => { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in'); });
    const t = window.setInterval(sweep, 1500);

    // Hero collage parallax: desktop pointer devices only, transform only.
    const art = main.querySelector<HTMLElement>('[data-parallax]');
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const y = Math.max(-1, Math.min(1, window.scrollY / Math.max(1, vh)));
        art?.style.setProperty('--py', String(y));
      });
    };
    const fine = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 900px)').matches;
    if (art && fine) window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      io.disconnect(); window.clearInterval(t);
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}
