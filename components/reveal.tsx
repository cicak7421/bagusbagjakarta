'use client';
import { useEffect } from 'react';

/**
 * Light scroll motion for the storefront, mounted once in <StoreShell> (off for checkout, cart and account).
 * Sections fade and rise 12px as they come into view; product cards do the same with a short stagger.
 *
 * All content is in the server HTML. The hidden start state only applies after this runs (it adds `rv`
 * to <html>), anything on screen at load is shown at once, prefers-reduced-motion turns it off,
 * and a periodic sweep makes sure nothing that has been scrolled past stays hidden.
 */
export default function Reveal() {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const main = document.querySelector<HTMLElement>('.toko main');
    if (!main) return;

    const els: HTMLElement[] = [];
    // Sections without product cards animate as one block.
    main.querySelectorAll<HTMLElement>('section').forEach(s => {
      if (s.parentElement?.closest('section') || s.querySelector('.pc')) return;
      s.dataset.rv = 'up'; els.push(s);
    });
    // Product cards animate per card, staggered by column.
    main.querySelectorAll<HTMLElement>('.pc').forEach(el => {
      const i = el.parentElement ? Array.from(el.parentElement.children).indexOf(el) % 5 : 0;
      el.dataset.rv = 'up';
      if (i) el.style.setProperty('--rv-d', `${i * 60}ms`);
      els.push(el);
    });

    const vh = window.innerHeight;
    els.forEach(el => { if (el.getBoundingClientRect().top < vh * 0.92) el.classList.add('is-in'); });
    const io = new IntersectionObserver(entries => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0.05 });
    els.forEach(el => { if (!el.classList.contains('is-in')) io.observe(el); });
    document.documentElement.classList.add('rv');

    // Tabs reveal hidden panels later: show their cards right away.
    const onClick = () => requestAnimationFrame(() => els.forEach(el => { if (el.offsetParent && el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in'); }));
    main.addEventListener('click', onClick);
    const t = window.setInterval(() => els.forEach(el => { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add('is-in'); }), 1500);
    return () => { io.disconnect(); window.clearInterval(t); main.removeEventListener('click', onClick); };
  }, []);
  return null;
}
