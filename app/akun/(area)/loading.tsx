/** Shown instantly while an account page loads (client-side navigation keeps the sidebar in place). */
export default function Loading() {
  return (
    <div className="akun-loading" aria-busy="true" aria-live="polite">
      <span className="skel akun-skel-h" />
      <span className="skel akun-skel-p" />
      <div className="akun-card"><span className="skel akun-skel-row" /><span className="skel akun-skel-row" /><span className="skel akun-skel-row" /></div>
      <span className="vh">Memuat…</span>
    </div>
  );
}
