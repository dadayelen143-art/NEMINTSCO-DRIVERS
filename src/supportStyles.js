// src/supportStyles.js
// Styles for Support.jsx, kept in JS so they always load with the component.
// Every colour reads the global theme variable first and falls back to the light theme value.
export const CSS = `
.support{
  --s-pri:var(--pri,#0891B2);--s-pri-d:var(--pri-d,#0E7490);--s-pri-l:var(--pri-l,rgba(8,145,178,.12));
  --s-ink:var(--ink,#0B2A33);--s-muted:var(--muted,#5B7C86);--s-line:var(--line,rgba(8,145,178,.16));
  --s-soft:var(--soft,rgba(8,145,178,.06));--s-grad:var(--grad,linear-gradient(135deg,#0A9DBE,#0B86B0 50%,#2C62D9));
  margin-top:6px;
}
.support-title{margin:6px 0 12px;font-size:22px}
.support-grid{display:grid;gap:14px;grid-template-columns:1fr}

.panel-head{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.panel-head>div:not(.seg){flex:1 1 160px;min-width:0}
.panel-head h2{margin:0;font-size:18px}
.panel-head p{margin:2px 0 0}
.seg{display:flex;gap:6px}

/* panel 1: customer service */
.call-panel{gap:12px}
a.call-btn{
  display:flex;align-items:center;justify-content:center;gap:12px;
  padding:16px 18px;border-radius:999px;text-decoration:none;
  background:var(--s-grad);color:#fff;font-weight:800;font-size:17px;line-height:1.2;
  box-shadow:0 12px 24px rgba(8,145,178,.4);transition:transform .1s,filter .2s;
}
a.call-btn:hover{filter:brightness(1.07)}
a.call-btn:active{transform:scale(.98)}
a.call-btn>span:first-child{font-size:24px}
a.call-btn small{display:block;font-size:14px;font-weight:600;opacity:.85;letter-spacing:.03em}
.copy-btn{align-self:center}
.after-title{margin:6px 0 0;font-size:15px;font-weight:700;color:var(--s-muted)}
.call-steps{list-style:none;margin:0;padding:0;counter-reset:s;display:flex;flex-direction:column;gap:8px}
.call-steps li{
  counter-increment:s;display:flex;gap:12px;align-items:flex-start;
  background:var(--s-soft);border-radius:16px;padding:10px 12px;font-size:14px;
}
.call-steps li::before{
  content:counter(s);flex:none;display:grid;place-items:center;width:26px;height:26px;
  border-radius:50%;background:var(--s-grad);color:#fff;font-weight:800;font-size:13px;
}

/* Facebook page callout */
.fb-card{
  display:flex;gap:12px;align-items:flex-start;padding:14px;border-radius:18px;
  background:var(--s-pri-l);border:1px solid var(--s-line);
}
.fb-ico{flex:none;font-size:26px;line-height:1}
.fb-card strong{display:block;font-size:15px;margin-bottom:2px}
.fb-card p{margin:0 0 10px;font-size:14px;line-height:1.55}
a.fb-btn{
  display:inline-flex;flex-direction:column;align-items:flex-start;gap:1px;
  padding:10px 16px;border-radius:14px;text-decoration:none;
  background:#1877F2;color:#fff;font-weight:700;font-size:14px;
}
a.fb-btn:hover{background:#1466D1}
a.fb-btn small{font-size:12px;font-weight:500;opacity:.85}

/* panel 2: guides */
.guide-panel{gap:10px}
.guide-group h3{margin:10px 0 8px;font-size:14px;font-weight:700;color:var(--s-muted)}
.acc{
  border:1px solid var(--s-line);border-radius:16px;background:var(--s-soft);
  margin-bottom:8px;overflow:hidden;
}
.acc summary{
  cursor:pointer;list-style:none;padding:12px 14px;font-weight:600;font-size:15px;
  display:flex;justify-content:space-between;align-items:center;gap:10px;
}
.acc summary::-webkit-details-marker{display:none}
.acc summary::after{content:'＋';flex:none;color:var(--s-pri);font-weight:800}
.acc[open] summary::after{content:'−'}
.acc[open]{background:var(--s-pri-l);border-color:var(--s-pri)}
.acc p{margin:0;padding:0 14px 14px;font-size:14px;line-height:1.6}
.guide-link{
  align-self:flex-start;margin-top:4px;font-weight:700;font-size:14px;
  color:var(--s-pri);text-decoration:none;border-bottom:2px solid var(--s-pri);
}
.guide-link:hover{color:var(--s-ink)}

@media (min-width:720px){
  .support-grid{grid-template-columns:1.4fr 1fr;align-items:start}
  .guide-panel{order:1}
  .call-panel{order:2}
}
`