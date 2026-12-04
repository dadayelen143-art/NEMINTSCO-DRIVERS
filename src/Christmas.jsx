// src/Christmas.jsx  (capital C: Vercel is case-sensitive)
// Christmas theme layered on top of theme.js. It switches itself on from Nov 15 to Jan 6 (Manila time)
// and off after that, so nothing needs to be removed later. To force it on or off, edit XMAS_FORCE.

const XMAS_FORCE = null // true = always on, false = always off, null = automatic by date

export const isXmas = () => {
  if (XMAS_FORCE !== null) return XMAS_FORCE
  const md = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' }).slice(5) // 'MM-DD'
  return md >= '11-15' || md <= '01-06'
}

export const XMAS_GREET = { en: 'Merry Christmas!', tl: 'Maligayang Pasko!', ceb: 'Malipayong Pasko!' }

/* ---------- little winter village banner (inline SVG, no image files) ---------- */
export function XmasScene() {
  const flake = (x, y, s, o = 0.9) => (
    <text key={x + '-' + y} x={x} y={y} fontSize={s} fill="#fff" opacity={o}>❄</text>
  )
  return (
    <svg className="xmas-scene" viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Merry Christmas">
      <defs>
        <linearGradient id="xsky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: 'var(--xs-top)' }} />
          <stop offset="0.6" style={{ stopColor: 'var(--xs-mid)' }} />
          <stop offset="1" style={{ stopColor: 'var(--xs-bot)' }} />
        </linearGradient>
      </defs>
      <rect width="400" height="120" fill="url(#xsky)" />

      {/* moon + stars */}
      <path d="M338 16a14 14 0 1 0 12 22a11 11 0 0 1-12-22z" fill="#F4FAFF" opacity=".9" />
      <text x="150" y="24" fontSize="10" fill="#FFE27A">✦</text>
      <text x="262" y="16" fontSize="8" fill="#FFE27A">✦</text>
      <text x="20" y="22" fontSize="8" fill="#FFE27A">✦</text>

      {/* hills */}
      <path d="M0 96 Q70 66 150 90 T290 86 T400 80 V120 H0z" style={{ fill: 'var(--xs-hill2)' }} />
      <path d="M0 106 Q80 86 170 102 T400 98 V120 H0z" style={{ fill: 'var(--xs-hill)' }} />

      {/* house */}
      <rect x="38" y="72" width="74" height="34" rx="2" fill="#D9423A" />
      <rect x="86" y="58" width="12" height="18" fill="#B8322C" />
      <rect x="84" y="55" width="16" height="6" rx="3" fill="#fff" />
      <polygon points="30,74 75,48 120,74" fill="#fff" />
      <polygon points="36,74 75,52 114,74" fill="#E9F6FA" />
      <rect x="48" y="82" width="16" height="14" rx="3" fill="#FFD66B" />
      <rect x="86" y="82" width="16" height="14" rx="3" fill="#FFD66B" />
      <rect x="69" y="88" width="12" height="18" rx="6" fill="#7A3B2E" />
      <path d="M36 106h78" stroke="#fff" strokeWidth="3" strokeLinecap="round" />

      {/* tree */}
      <rect x="318" y="94" width="8" height="12" fill="#7A4A2B" />
      <polygon points="322,50 304,76 340,76" fill="#1F8A5B" />
      <polygon points="322,62 300,90 344,90" fill="#1A7A50" />
      <polygon points="322,76 296,102 348,102" fill="#176B45" />
      <path d="M304 76l18-26 18 26" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity=".8" />
      <polygon points="322,40 324.5,46 331,46.5 326,50.5 327.5,57 322,53.5 316.5,57 318,50.5 313,46.5 319.5,46" fill="#FFC83D" />
      <circle cx="312" cy="82" r="2.6" fill="#FF5A5F" /><circle cx="332" cy="86" r="2.6" fill="#FFD23F" />
      <circle cx="318" cy="96" r="2.6" fill="#4DA3FF" /><circle cx="330" cy="72" r="2.2" fill="#FF5A5F" />

      {/* Santa and the sleigh */}
      <g transform="translate(168 22)">
        <path d="M-40 18 L-8 14" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeDasharray="2 5" opacity=".9" />
        <path d="M0 22 h50 q-3 15 -24 15 q-22 0 -26 -15z" fill="#1F7A8C" />
        <path d="M-4 40 q30 7 58 -4 q7 -3 4 -11" fill="none" stroke="#F5B82E" strokeWidth="3" strokeLinecap="round" />
        <rect x="38" y="6" width="14" height="16" rx="4" fill="#9B5A2E" transform="rotate(12 45 14)" />
        <rect x="42" y="2" width="6" height="6" rx="1" fill="#FF5A5F" transform="rotate(12 45 5)" />
        <circle cx="22" cy="14" r="10" fill="#D9423A" />
        <circle cx="22" cy="9" r="5.5" fill="#FFD9B8" />
        <path d="M16.5 8 q5.5 -13 11 0z" fill="#D9423A" />
        <circle cx="28.5" cy="-1" r="2.4" fill="#fff" />
        <path d="M17 10 q5 9 10 0z" fill="#fff" />
        <circle cx="20" cy="8" r="0.9" fill="#3A2A1F" /><circle cx="24" cy="8" r="0.9" fill="#3A2A1F" />
      </g>

      {flake(60, 30, 9)}{flake(120, 14, 7, 0.7)}{flake(230, 40, 8)}{flake(280, 24, 10, 0.8)}
      {flake(370, 48, 8)}{flake(200, 90, 7, 0.7)}{flake(14, 60, 7, 0.7)}
    </svg>
  )
}

/* ---------- styles: injected after THEME_CSS so they override the colors ---------- */
export const XMAS_CSS = `
:root{
  --bg:#E6F7F4;--bg-a:#9FE0D6;--bg-b:#FFDCCB;
  --ink:#0E2A2B;--muted:#587677;
  --line:rgba(15,118,110,.18);--soft:rgba(15,118,110,.07);--row-on:rgba(200,52,47,.08);
  --pri:#C8342F;--pri-d:#A32620;--pri-l:rgba(200,52,47,.12);
  --grad:linear-gradient(135deg,#1C9C86 0%,#127A68 52%,#0B5E4E 100%);
  --grad-red:linear-gradient(135deg,#EF5B55 0%,#D23A34 55%,#B02620 100%);
  --shadow:0 10px 30px rgba(12,100,90,.14);
  --xs-top:#6FD3C8;--xs-mid:#B6EBE3;--xs-bot:#FFE8D8;--xs-hill:#F7FCFF;--xs-hill2:#D7F0F2;
}
:root[data-theme='dark']{
  --bg:#06141C;--bg-a:#0E4152;--bg-b:#3A1220;
  --ink:#F1FAF8;--muted:#93B5B8;
  --line:rgba(255,255,255,.11);--soft:rgba(255,255,255,.05);--row-on:rgba(255,123,127,.14);
  --pri:#FF7B7F;--pri-d:#FFB0B2;--pri-l:rgba(255,123,127,.18);
  --grad:linear-gradient(135deg,#1FA58F 0%,#137A69 55%,#0B5A4B 100%);
  --grad-red:linear-gradient(135deg,#F0605A 0%,#CF3A34 55%,#A82620 100%);
  --glass-strong:rgba(9,36,44,.88);--modal:#0C2A31;
  --xs-top:#0B3A4A;--xs-mid:#12586A;--xs-bot:#3A2A3C;--xs-hill:#C9DDE6;--xs-hill2:#7FA2B5;
}
body{
  background:
    radial-gradient(800px 520px at 92% -8%,var(--bg-a),transparent 60%),
    radial-gradient(760px 520px at -10% 105%,var(--bg-b),transparent 60%),
    var(--bg);
  background-attachment:fixed;
}
.wrap{position:relative;z-index:1}

/* falling snow */
body::before{
  content:'';position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.85;
  background-image:
    radial-gradient(3px 3px at 20px 30px,#fff 98%,transparent),
    radial-gradient(2px 2px at 90px 130px,#fff 98%,transparent),
    radial-gradient(4px 4px at 160px 70px,rgba(255,255,255,.9) 98%,transparent),
    radial-gradient(2px 2px at 230px 190px,#fff 98%,transparent),
    radial-gradient(3px 3px at 300px 110px,#fff 98%,transparent),
    radial-gradient(2px 2px at 60px 210px,#fff 98%,transparent);
  background-size:320px 240px;
  animation:xsnow 16s linear infinite;
}
@keyframes xsnow{to{background-position:0 240px}}

/* snowy ground along the bottom of the screen */
body::after{
  content:'';position:fixed;left:-10%;right:-10%;bottom:-70px;height:150px;pointer-events:none;z-index:0;
  border-radius:50% 50% 0 0;background:rgba(255,255,255,.85);
}
:root[data-theme='dark'] body::after{background:rgba(190,220,235,.16)}

/* banner */
.xmas-scene{
  display:block;width:100%;height:112px;margin:0 0 14px;border-radius:24px;
  border:1px solid var(--edge);box-shadow:var(--shadow);
}

/* red accents */
.accent{background:var(--grad-red);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
.top-nav button.nav-item.on{background:var(--grad-red);box-shadow:0 6px 14px rgba(200,52,47,.38)}
.fab{background:var(--grad-red);box-shadow:0 8px 20px rgba(200,52,47,.45)}
.fab.on{box-shadow:0 0 0 3px var(--pri-l),0 8px 20px rgba(200,52,47,.45)}
.hero::before{content:'❄';position:absolute;left:14px;bottom:6px;font-size:54px;opacity:.14;pointer-events:none}

/* string of Christmas lights on the top menu */
.top-nav::before{
  content:'';position:absolute;left:26px;right:26px;top:-6px;height:10px;pointer-events:none;
  background:
    radial-gradient(circle at 8px 5px,#FF5A5F 0 3.5px,transparent 4.5px) 0 0/120px 10px repeat-x,
    radial-gradient(circle at 38px 5px,#FFD23F 0 3.5px,transparent 4.5px) 0 0/120px 10px repeat-x,
    radial-gradient(circle at 68px 5px,#3DDC97 0 3.5px,transparent 4.5px) 0 0/120px 10px repeat-x,
    radial-gradient(circle at 98px 5px,#4DA3FF 0 3.5px,transparent 4.5px) 0 0/120px 10px repeat-x;
  filter:drop-shadow(0 0 4px rgba(255,210,63,.65));
  animation:xtwinkle 2.4s ease-in-out infinite;
}
@keyframes xtwinkle{50%{opacity:.5}}

@media (prefers-reduced-motion:reduce){body::before,.top-nav::before{animation:none}}
@media (min-width:720px){.xmas-scene{height:140px}}
`