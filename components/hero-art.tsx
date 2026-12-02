/**
 * Ilustrasi vektor di sisi kanan hero beranda: tiga jenis tas (paperbag, tote spunbond, coolerbag)
 * dengan area sablon "LOGO KAMU". Murni SVG (tanpa foto), warna mengikuti gradien judul hero.
 * Dekoratif saja → aria-hidden. Animasi melayang dimatikan untuk prefers-reduced-motion (app/home.css).
 */
export default function HeroArt() {
  return (
    <div className="hx-ill" aria-hidden="true">
      <svg viewBox="0 0 540 470" role="presentation" focusable="false">
        <defs>
          <linearGradient id="hxTote" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#a5b4fc" />
            <stop offset=".55" stopColor="#6366f1" />
            <stop offset="1" stopColor="#4338ca" />
          </linearGradient>
          <linearGradient id="hxToteBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4338ca" />
            <stop offset="1" stopColor="#312e81" />
          </linearGradient>
          <linearGradient id="hxPaper" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fef3c7" />
            <stop offset=".6" stopColor="#fcd34d" />
            <stop offset="1" stopColor="#f59e0b" />
          </linearGradient>
          <linearGradient id="hxCool" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#fbcfe8" />
            <stop offset=".55" stopColor="#f472b6" />
            <stop offset="1" stopColor="#db2777" />
          </linearGradient>
          <linearGradient id="hxShine" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" stopOpacity=".35" />
            <stop offset="1" stopColor="#fff" stopOpacity="0" />
          </linearGradient>
          <radialGradient id="hxGlow" cx=".5" cy=".5" r=".5">
            <stop offset="0" stopColor="#a78bfa" stopOpacity=".55" />
            <stop offset=".6" stopColor="#ec4899" stopOpacity=".18" />
            <stop offset="1" stopColor="#ec4899" stopOpacity="0" />
          </radialGradient>
          <filter id="hxBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="10" /></filter>
        </defs>

        {/* cahaya & orbit */}
        <ellipse cx="275" cy="250" rx="250" ry="210" fill="url(#hxGlow)" />
        <ellipse className="hx-orbit" cx="270" cy="262" rx="238" ry="150" fill="none" stroke="rgba(255,255,255,.16)" strokeWidth="1.5" strokeDasharray="3 9" />

        {/* bayangan lantai */}
        <ellipse cx="135" cy="420" rx="80" ry="10" fill="#000" opacity=".45" filter="url(#hxBlur)" />
        <ellipse cx="415" cy="418" rx="82" ry="10" fill="#000" opacity=".45" filter="url(#hxBlur)" />
        <ellipse cx="272" cy="440" rx="105" ry="12" fill="#000" opacity=".55" filter="url(#hxBlur)" />

        {/* PAPERBAG (kiri, belakang) */}
        <g transform="rotate(-9 130 300)">
          <g className="hx-float hx-float--b">
            <path d="M100 196 C100 132 160 132 160 196" fill="none" stroke="#b45309" strokeWidth="6" strokeLinecap="round" />
            <path d="M58 190 H202 L210 404 H50 Z" fill="url(#hxPaper)" />
            <path d="M58 190 H202 L203 214 H57 Z" fill="#000" opacity=".1" />
            <path d="M178 190 L210 404 H192 L170 190 Z" fill="#000" opacity=".1" />
            <circle cx="100" cy="205" r="4" fill="#92400e" /><circle cx="160" cy="205" r="4" fill="#92400e" />
            <path d="M70 230 L80 390" stroke="url(#hxShine)" strokeWidth="10" strokeLinecap="round" opacity=".6" />
            <text x="114" y="322" textAnchor="middle" fill="#92400e" opacity=".55" fontFamily="inherit" fontWeight="800" fontSize="13" letterSpacing=".5">PAPERBAG</text>
          </g>
        </g>

        {/* COOLERBAG (kanan, belakang) */}
        <g transform="rotate(8 415 300)">
          <g className="hx-float hx-float--c">
            <path d="M372 206 C372 150 458 150 458 206" fill="none" stroke="#9d174d" strokeWidth="11" strokeLinecap="round" />
            <rect x="340" y="196" width="150" height="206" rx="22" fill="url(#hxCool)" />
            <path d="M352 226 H478" stroke="#fff" strokeOpacity=".75" strokeWidth="3" strokeDasharray="5 5" strokeLinecap="round" />
            <rect x="466" y="220" width="9" height="20" rx="4" fill="#fff" opacity=".9" />
            <rect x="352" y="250" width="126" height="138" rx="14" fill="#fff" opacity=".1" />
            <path d="M356 250 L360 382" stroke="url(#hxShine)" strokeWidth="10" strokeLinecap="round" opacity=".55" />
            <text x="415" y="330" textAnchor="middle" fill="#fff" opacity=".7" fontFamily="inherit" fontWeight="800" fontSize="15" letterSpacing="1">COOLER</text>
          </g>
        </g>

        {/* TOTE SPUNBOND (tengah, depan) */}
        <g className="hx-float hx-float--a">
          <path d="M226 176 C226 92 318 92 318 176" fill="none" stroke="url(#hxToteBack)" strokeWidth="15" strokeLinecap="round" />
          <path d="M178 170 H366 L376 424 H168 Z" fill="url(#hxTote)" />
          <path d="M178 170 H366 L367 190 H177 Z" fill="#000" opacity=".14" />
          <path d="M186 200 H358" stroke="#fff" strokeOpacity=".45" strokeWidth="2" strokeDasharray="6 6" />
          <path d="M176 412 H368" stroke="#fff" strokeOpacity=".3" strokeWidth="2" strokeDasharray="6 6" />
          <path d="M190 214 L196 404" stroke="url(#hxShine)" strokeWidth="14" strokeLinecap="round" opacity=".55" />
          {/* area sablon */}
          <circle cx="272" cy="300" r="62" fill="#fff" opacity=".12" />
          <circle cx="272" cy="300" r="62" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2" strokeDasharray="7 7" className="hx-spin" />
          <text x="272" y="300" textAnchor="middle" fill="#fff" fontFamily="inherit" fontWeight="800" fontSize="30" letterSpacing="-1">LOGO</text>
          <text x="272" y="324" textAnchor="middle" fill="#fff" opacity=".8" fontFamily="inherit" fontWeight="700" fontSize="13" letterSpacing="3">KAMU</text>
          <path d="M208 176 C208 70 336 70 336 176" fill="none" stroke="#c7d2fe" strokeWidth="15" strokeLinecap="round" />
          <path d="M208 176 C208 70 336 70 336 176" fill="none" stroke="#6366f1" strokeOpacity=".5" strokeWidth="2" strokeDasharray="5 6" />
        </g>

        {/* tetes tinta sablon & kilau */}
        <g className="hx-twinkle">
          <circle cx="58" cy="150" r="9" fill="#fde68a" />
          <circle cx="492" cy="132" r="7" fill="#f9a8d4" />
          <circle cx="508" cy="330" r="6" fill="#38bdf8" />
          <circle cx="40" cy="300" r="5" fill="#4ade80" />
        </g>
        <path className="hx-twinkle hx-twinkle--2" d="M446 66 L451 81 L466 86 L451 91 L446 106 L441 91 L426 86 L441 81 Z" fill="#fff" opacity=".9" />
        <path className="hx-twinkle" d="M120 70 L123.5 80.5 L134 84 L123.5 87.5 L120 98 L116.5 87.5 L106 84 L116.5 80.5 Z" fill="#fde68a" />
        <path className="hx-twinkle hx-twinkle--2" d="M300 30 L302.5 37.5 L310 40 L302.5 42.5 L300 50 L297.5 42.5 L290 40 L297.5 37.5 Z" fill="#c7d2fe" />
      </svg>
    </div>
  );
}
