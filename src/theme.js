// src/theme.js
// All app styles live here and are injected by App.jsx, so no stylesheet import can go missing or clash.
export const THEME_CSS = `
:root{
  --bg:#ECFAFF;--bg-a:#B8EEF8;--bg-b:#C4DEFF;
  --ink:#0B2A33;--muted:#5B7C86;
  --glass:rgba(255,255,255,.62);--glass-strong:rgba(255,255,255,.9);--edge:rgba(255,255,255,.95);
  --line:rgba(8,145,178,.16);--soft:rgba(8,145,178,.06);--row-on:rgba(8,145,178,.08);
  --input:rgba(255,255,255,.8);--modal:#FFFFFF;
  --pri:#0891B2;--pri-d:#0E7490;--pri-l:rgba(8,145,178,.12);
  --grad:linear-gradient(135deg,#0A9DBE 0%,#0B86B0 50%,#2C62D9 100%);
  --green:#2FB26A;--amber:#F5A524;--red:#E0525E;
  --danger-bg:rgba(224,82,94,.06);--danger-line:rgba(224,82,94,.3);--danger-hover:rgba(224,82,94,.1);
  --shadow:0 10px 30px rgba(8,120,150,.12);
  --r:24px;
  color-scheme:light;
}
:root[data-theme='dark']{
  --bg:#061418;--bg-a:#0B4F5F;--bg-b:#0B2C57;
  --ink:#E8FBFF;--muted:#8FB7C2;
  --glass:rgba(255,255,255,.06);--glass-strong:rgba(10,38,48,.88);--edge:rgba(255,255,255,.12);
  --line:rgba(255,255,255,.1);--soft:rgba(255,255,255,.05);--row-on:rgba(34,211,238,.14);
  --input:rgba(255,255,255,.06);--modal:#0C2A34;
  --pri:#22D3EE;--pri-d:#67E8F9;--pri-l:rgba(34,211,238,.18);
  --green:#43C98A;--amber:#F7B84B;--red:#F06B76;
  --danger-bg:rgba(240,107,118,.08);--danger-line:rgba(240,107,118,.35);--danger-hover:rgba(240,107,118,.14);
  --shadow:0 10px 30px rgba(0,0,0,.45);
  color-scheme:dark;
}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%}
body{
  margin:0;color:var(--ink);
  font:16px/1.5 'Plus Jakarta Sans','Poppins',system-ui,-apple-system,'Segoe UI',sans-serif;
  background:
    radial-gradient(800px 520px at 92% -8%,var(--bg-a),transparent 60%),
    radial-gradient(760px 520px at -10% 105%,var(--bg-b),transparent 60%),
    radial-gradient(520px 420px at 50% 38%,rgba(34,211,238,.16),transparent 70%),
    var(--bg);
  background-attachment:fixed;min-height:100vh;
}
h1,h2,h3{margin:0;font-weight:800;letter-spacing:-.02em;line-height:1.15}
h1{font-size:clamp(22px,4.5vw,28px)}
h2{font-size:20px;margin-bottom:6px}
b,strong{font-weight:700}
svg{display:block}

/* ---------- layout ---------- */
.wrap{max-width:1040px;margin:0 auto;padding:16px 16px 48px;
  padding-top:max(16px,env(safe-area-inset-top));padding-bottom:max(48px,env(safe-area-inset-bottom))}
.wrap.wide{max-width:1200px}
.wrap.login{padding-bottom:48px}
.center{text-align:center;padding-top:24px}
.muted{color:var(--muted)}.small{font-size:13px}
.row{display:flex;flex-wrap:wrap;gap:12px;align-items:flex-end;margin-bottom:14px}
.row.end{justify-content:flex-end;margin:0}
.grow{flex:1 1 180px}
.desktop-only{display:none !important}

/* ---------- header ---------- */
.top{display:flex;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px}
.who{display:flex;align-items:center;gap:10px;min-width:0}
.who-name{font-weight:800;letter-spacing:.01em;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.top-right,.login-tools{display:flex;align-items:center;gap:8px;flex:none}
.logo{
  flex:none;display:grid;place-items:center;width:42px;height:42px;font-size:22px;
  background:var(--grad);border-radius:14px;box-shadow:0 6px 16px rgba(8,145,178,.35);
}
.big-logo{width:72px;height:72px;font-size:40px;border-radius:24px;margin-bottom:16px}

/* ---------- greeting ---------- */
.greet{display:flex;justify-content:space-between;align-items:center;gap:16px;margin:8px 0 20px}
.greet-copy{min-width:0}
.greet-kicker{color:var(--muted);font-size:15px;font-weight:500}
.greet h1{font-size:clamp(28px,7.5vw,40px);margin:2px 0 8px;overflow-wrap:anywhere}
.greet p{margin:0;color:var(--muted);max-width:300px;font-size:15px}
.avatar{
  flex:none;display:grid;place-items:center;border-radius:50%;font-weight:800;color:#fff;
  background:var(--grad);box-shadow:0 0 0 5px var(--glass-strong),var(--shadow);
}
.avatar.lg{width:clamp(76px,22vw,112px);height:clamp(76px,22vw,112px);font-size:clamp(30px,9vw,44px)}
.avatar.xl{width:104px;height:104px;font-size:44px;margin:4px auto 10px}

/* ---------- cards ---------- */
.card{
  background:var(--glass);border:1px solid var(--edge);border-radius:var(--r);
  -webkit-backdrop-filter:blur(22px) saturate(1.7);backdrop-filter:blur(22px) saturate(1.7);
  padding:18px;margin-bottom:14px;box-shadow:var(--shadow),inset 0 1px 0 rgba(255,255,255,.55);
  display:flex;flex-direction:column;gap:8px;
}
.notice{background:var(--pri-l);border-color:var(--line)}

/* ---------- buttons / inputs ---------- */
button{
  font-family:inherit;font-weight:600;font-size:15px;line-height:1;
  padding:13px 20px;border:0;border-radius:999px;
  background:var(--grad);color:#fff;cursor:pointer;
  box-shadow:0 8px 18px rgba(8,145,178,.3);
  transition:transform .1s,filter .2s,background .2s;
}
button:hover:not(:disabled){filter:brightness(1.07)}
button:active:not(:disabled){transform:scale(.97)}
button:disabled{opacity:.5;cursor:not-allowed}
button.primary{background:var(--grad)}
button.ghost{
  background:var(--glass);color:var(--ink);border:1px solid var(--edge);box-shadow:none;
  -webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);
}
button.ghost:hover:not(:disabled){background:var(--pri-l);filter:none}
button.icon{padding:0;width:42px;height:42px;display:grid;place-items:center;border-radius:50%}
button.mini{padding:7px 13px;font-size:12px}
label{display:flex;flex-direction:column;gap:6px;font-weight:600;font-size:14px}
input,select{
  font:inherit;font-weight:400;padding:12px 16px;border:1px solid var(--edge);
  border-radius:16px;background:var(--input);color:var(--ink);min-width:0;width:100%;
  -webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);
}
input::placeholder{color:var(--muted)}
input[type='checkbox']{accent-color:var(--pri)}
input[type='file']{padding:10px}
input[type='file']::file-selector-button{
  font:inherit;font-weight:600;font-size:14px;margin-right:12px;padding:8px 16px;border:0;border-radius:999px;
  background:var(--grad);color:#fff;cursor:pointer;
}
.lang-select{width:auto;padding:0 14px;height:42px;border-radius:999px;font-size:14px;font-weight:700;background:var(--glass)}
.date{max-width:220px;margin-bottom:14px}
.row .date{margin:0}
:focus-visible{outline:3px solid var(--pri);outline-offset:2px}
.err{color:var(--red);margin:0;font-size:14px}

/* ---------- login ---------- */
.login{position:relative;display:grid;gap:24px;align-content:center;min-height:100vh;padding-top:72px}
.login-tools{position:absolute;top:max(16px,env(safe-area-inset-top));right:16px}
.login-copy{text-align:left}
.brand{font-size:clamp(36px,9vw,58px);font-weight:800;line-height:1.05}
.accent{background:var(--grad);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
.lead{font-size:clamp(15px,2.4vw,18px);max-width:420px;margin:14px 0 0}
.login-card{padding:24px;gap:14px;max-width:440px;width:100%}
.login-card button{width:100%;padding:16px}

/* ---------- driver: hero goal card ---------- */
.driver-grid{display:grid;gap:14px;grid-template-columns:1fr}
.hero{
  background:var(--grad);border:0;color:#fff;position:relative;overflow:hidden;gap:6px;padding:22px;
  box-shadow:0 18px 36px rgba(8,145,178,.38);
  -webkit-backdrop-filter:none;backdrop-filter:none;
}
.hero>:not(.hero-art):not(.hero-go){position:relative;z-index:1}
.hero-art{position:absolute;right:0;bottom:0;width:62%;height:auto;pointer-events:none}
.hero-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
.chip{
  display:inline-flex;align-items:center;gap:6px;align-self:flex-start;
  background:rgba(255,255,255,.22);color:#fff;border-radius:999px;padding:5px 12px;
  font-size:12px;font-weight:700;
}
.timer{
  background:rgba(255,255,255,.2);color:#fff;border-radius:999px;padding:5px 12px;
  font-size:13px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:.03em;
}
.hero-sub{font-size:14px;opacity:.85;margin-top:4px}
.big{font-size:clamp(38px,11vw,60px);font-weight:800;line-height:1.05;letter-spacing:-.03em;padding-right:56px}
.hero-go{
  position:absolute;right:20px;top:92px;z-index:2;width:46px;height:46px;padding:0;border-radius:50%;
  display:grid;place-items:center;background:#fff;color:var(--pri-d);box-shadow:0 8px 18px rgba(0,0,0,.18);
}
.hero-go:hover:not(:disabled){filter:none;background:#E6FAFF}
.bar-row{display:flex;align-items:center;gap:12px;margin:8px 0 2px}
.bar-row span{font-size:13px;font-weight:700;min-width:36px;text-align:right}
.bar{flex:1;height:12px;background:rgba(255,255,255,.28);border-radius:999px;overflow:hidden}
.bar i{display:block;height:100%;background:#fff;border-radius:999px;transition:width .6s}
.goal{margin:2px 0 0;font-size:14px}
.reward{
  margin:8px 0 0;display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.2);color:#fff;
  padding:10px 14px;border-radius:16px;font-weight:600;font-size:14px;
}
.coin{
  flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;
  background:#fff;color:var(--pri-d);font-weight:800;font-size:14px;
}

/* ---------- stat tiles ---------- */
.stats{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:14px}
.stats.four{grid-template-columns:repeat(auto-fit,minmax(160px,1fr))}
.stat{gap:2px;margin:0;padding:16px 14px;align-items:flex-start;min-width:0}
.stat strong{font-size:clamp(20px,5vw,26px);line-height:1.15;overflow-wrap:anywhere;margin-top:8px}
.stat .muted{font-size:13px;line-height:1.3}
.stat small{font-size:11px;line-height:1.3}
.ico{
  flex:none;display:grid;place-items:center;width:40px;height:40px;font-size:20px;
  background:var(--pri-l);color:var(--pri);border-radius:50%;
}
.ico.violet{background:linear-gradient(145deg,#C7B6FF,#9A86F8);color:#fff}
.ico.blue{background:linear-gradient(145deg,#9CC0FF,#5B8DEF);color:#fff}
.ico.orange{background:linear-gradient(145deg,#FFC2A8,#FF7E6B);color:#fff}
.ico.green{background:linear-gradient(145deg,#8FE3B8,#2FB26A);color:#fff}

/* ---------- tiers as task rows (two-column grid: circle | text, always left-aligned) ---------- */
.tiers{list-style:none;margin:6px 0 0;padding:0}
.tiers li{
  display:grid;grid-template-columns:26px 1fr;align-items:center;justify-items:start;column-gap:14px;
  padding:12px 14px;margin-bottom:8px;text-align:left;
  border-radius:18px;background:var(--soft);color:var(--muted);
}
.tiers li div{display:flex;flex-direction:column;align-items:flex-start;min-width:0;margin:0;text-align:left}
.tiers li b{font-size:15px;font-weight:700}
.tiers li small{font-size:13px}
.check{
  flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;
  border:2px solid var(--line);font-size:14px;font-weight:800;color:#fff;
}
.tiers li.on{background:var(--glass-strong);color:var(--ink);box-shadow:var(--shadow)}
.tiers li.on .check{background:var(--pri);border-color:var(--pri)}

/* ---------- profile ---------- */
.profile-card{align-items:center;text-align:center;gap:6px}
.profile-card button{margin-top:12px}

/* ---------- sticky top nav (big tap targets) ---------- */
.top-nav{
  position:sticky;top:max(8px,env(safe-area-inset-top));z-index:40;
  display:flex;align-items:center;gap:4px;padding:6px;margin:0 0 18px;
  background:var(--glass-strong);border:1px solid var(--edge);border-radius:28px;
  -webkit-backdrop-filter:blur(22px) saturate(1.7);backdrop-filter:blur(22px) saturate(1.7);
  box-shadow:0 12px 32px rgba(8,120,150,.2),inset 0 1px 0 rgba(255,255,255,.6);
}
.top-nav button.nav-item{
  flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
  min-width:0;min-height:56px;padding:6px 4px;background:none;box-shadow:none;
  color:var(--muted);border-radius:20px;font-size:12px;font-weight:600;
}
.top-nav button.nav-item:hover:not(:disabled){background:var(--pri-l);filter:none}
.top-nav button.nav-item.on{color:#fff;background:var(--grad);box-shadow:0 6px 14px rgba(8,145,178,.35)}
.nav-label{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fab{
  flex:none;display:grid;place-items:center;width:56px;height:56px;padding:0;margin:0 2px;
  border-radius:50%;background:var(--grad);color:#fff;text-decoration:none;
  box-shadow:0 8px 20px rgba(8,145,178,.45);
}
.fab.on{box-shadow:0 0 0 3px var(--pri-l),0 8px 20px rgba(8,145,178,.45)}
:root[data-theme='dark'] .tiers li.on .check{color:#04252d}

/* guards against leftover rules from the old yellow stylesheet */
.stat{flex-direction:column}
.hero::after{content:none}
.tiers li.on span:first-child::before{content:none}

/* ---------- admin ---------- */
.tbl{width:100%;border-collapse:separate;border-spacing:0}
.tbl th,.tbl td{text-align:left;padding:12px 10px;border-top:1px solid var(--line)}
.tbl th{border-top:0;color:var(--muted);font-weight:600;font-size:13px;white-space:nowrap}
.tbl td.name{font-weight:600}
.tbl td.name .mini{margin-left:6px;vertical-align:middle}
.tbl td.earn{font-weight:700}
.tbl tr.on td{background:var(--row-on)}
.tbl tr.on td.earn{color:var(--pri)}
.tbl .empty td{text-align:center;padding:24px}
.hint{margin:0 0 14px}

.danger{border-color:var(--danger-line);background:var(--danger-bg)}
.del{background:var(--red);color:#fff;box-shadow:0 8px 18px rgba(224,82,94,.28)}
.ghost-del{background:var(--glass);color:var(--red);border:1px solid var(--danger-line);box-shadow:none}
.ghost-del:hover:not(:disabled){background:var(--danger-hover);filter:none}

.overlay{
  position:fixed;inset:0;z-index:60;display:grid;place-items:center;padding:16px;
  background:rgba(6,30,40,.5);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);
}
.modal{max-width:440px;width:100%;margin:0;gap:12px;padding:22px;max-height:92vh;overflow:auto;background:var(--modal)}
.modal p{margin:0}
.modal form{display:flex;flex-direction:column;gap:12px}
.pw-row{display:flex;gap:8px}
.pw-row input{flex:1}
.creds{
  background:var(--pri-l);border-radius:16px;padding:12px 14px;
  font:600 14px/1.6 ui-monospace,Menlo,Consolas,monospace;word-break:break-all;white-space:pre-line;
}

/* ---------- admin: upload indicator ---------- */
.sync{gap:10px;border-left:6px solid var(--green)}
.sync.soon{border-left-color:var(--amber)}
.sync.late{border-left-color:var(--red)}
.sync-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.sync-text{display:flex;flex-direction:column;flex:1 1 180px;min-width:0}
.dot{
  flex:none;width:12px;height:12px;border-radius:50%;background:var(--green);
  box-shadow:0 0 0 0 rgba(47,178,106,.5);animation:pulse 2s infinite;
}
.sync.soon .dot{background:var(--amber);box-shadow:0 0 0 0 rgba(245,165,36,.5)}
.sync.late .dot{background:var(--red);box-shadow:0 0 0 0 rgba(224,82,94,.5)}
.sync-timer{background:var(--grad);color:#fff;border-radius:999px;padding:5px 12px;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}
.sync.late .sync-timer{background:var(--red)}
.sync-bar{height:8px;background:var(--line);margin:0;border-radius:999px;overflow:hidden}
.sync-bar i{display:block;height:100%;background:var(--green);border-radius:999px}
.sync.soon .sync-bar i{background:var(--amber)}
.sync.late .sync-bar i{background:var(--red)}
@keyframes pulse{70%{box-shadow:0 0 0 10px rgba(0,0,0,0)}100%{box-shadow:0 0 0 0 rgba(0,0,0,0)}}
@media (prefers-reduced-motion:reduce){.dot{animation:none}.bar i{transition:none}button{transition:none}}

/* ---------- tablet and up ---------- */
@media (min-width:720px){
  .top-nav{max-width:600px;margin-left:auto;margin-right:auto}
  .top-nav button.nav-item{flex-direction:row;gap:8px;font-size:14px}
  .wrap{padding-left:24px;padding-right:24px}
  .login{grid-template-columns:1.1fr 1fr;align-items:center;gap:48px;padding-top:24px}
  .login-card{justify-self:end}
  .driver-grid{grid-template-columns:1.2fr 1fr;align-items:start}
  .desktop-only{display:flex !important}
  .greet p{max-width:380px}
}

/* ---------- phone: table becomes cards ---------- */
@media (max-width:719px){
  .row>button{flex:1 1 calc(50% - 6px)}
  .row .date{max-width:none;flex:1 1 100%}
  .tbl,.tbl tbody,.tbl tr,.tbl td{display:block;width:100%}
  .tbl thead{display:none}
  .tbl tr{
    border:1px solid var(--line);border-radius:18px;padding:6px 14px;margin-bottom:10px;background:var(--glass-strong);
  }
  .tbl tr.on{background:var(--row-on);border-color:var(--pri)}
  .tbl td,.tbl tr.on td{
    display:flex;justify-content:space-between;align-items:center;gap:12px;border:0;padding:6px 0;background:none;text-align:right;
  }
  .tbl td::before{content:attr(data-label);color:var(--muted);font-weight:500;text-align:left}
  .tbl .empty{border:0;background:none;padding:0}
  .tbl .empty td{display:block;text-align:center}
  .tbl .empty td::before{content:none}
  .row.end button{flex:1}
}
@media (max-width:380px){
  .stats{gap:8px}
  .stat{padding:14px 10px}
  .nav-label{font-size:10px}
}
`