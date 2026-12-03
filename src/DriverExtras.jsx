// src/DriverExtras.jsx
// Driver-side add-ons: (1) a loud "earnings update every 2 hours" notice,
// (2) total kilometers for any date range the driver picks (e.g. Oct 28 - Nov 1).
// Styles are exported as EXTRAS_CSS and injected from App.jsx, same as TEAM_CSS.
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

const todayPH = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
const shift = (iso, days) => {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-CA')
}
const fmt = (iso) => new Date(iso + 'T00:00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })

const COPY = {
  en: {
    delayTitle: 'Earnings update every 2 hours',
    delayText: 'New trips can take up to 2 hours to show here. If a trip is missing, check again later.',
    title: 'Total kilometers',
    sub: 'Pick any dates to see how far you drove.',
    from: 'From',
    to: 'To',
    d7: 'Last 7 days',
    d30: 'Last 30 days',
    month: 'This month',
    trips: 'trips',
    days: 'days worked',
    note: 'Based on uploaded records, which refresh about every 2 hours. Records older than 60 days are removed.',
  },
  tl: {
    delayTitle: 'Ina-update ang kita kada 2 oras',
    delayText: 'Maaaring abutin ng hanggang 2 oras bago lumabas dito ang mga bagong biyahe. Kung wala pa ang isang biyahe, tingnan ulit mamaya.',
    title: 'Kabuuang kilometro',
    sub: 'Pumili ng petsa para makita kung gaano kalayo ang naimaneho mo.',
    from: 'Mula',
    to: 'Hanggang',
    d7: 'Huling 7 araw',
    d30: 'Huling 30 araw',
    month: 'Ngayong buwan',
    trips: 'biyahe',
    days: 'araw na nagtrabaho',
    note: 'Batay sa mga na-upload na record na nire-refresh kada 2 oras. Binubura ang mga record na mas luma sa 60 araw.',
  },
  ceb: {
    delayTitle: 'Gi-update ang kita matag 2 ka oras',
    delayText: 'Mahimong molungtad og hangtod 2 ka oras sa dili pa makita dinhi ang bag-ong mga trip. Kung wala pa ang usa ka trip, tan-awa pag-usab unya.',
    title: 'Total nga kilometro',
    sub: 'Pili og petsa aron makita kung unsa kalayo ang imong nadrayb.',
    from: 'Gikan',
    to: 'Hangtod',
    d7: 'Katapusang 7 ka adlaw',
    d30: 'Katapusang 30 ka adlaw',
    month: 'Karong bulana',
    trips: 'ka trip',
    days: 'ka adlaw nga nagtrabaho',
    note: 'Base sa na-upload nga mga record nga ma-refresh matag 2 ka oras. Gitangtang ang mga record nga mas daan sa 60 ka adlaw.',
  },
}

/* ---------- loud notice: data is delayed up to 2 hours ---------- */
export function DelayNotice({ lang = 'en' }) {
  const x = COPY[lang] || COPY.en
  return (
    <aside className="delay-note" role="note">
      <span className="delay-ico" aria-hidden="true">⏳</span>
      <div>
        <strong>{x.delayTitle}</strong>
        <p>{x.delayText}</p>
      </div>
    </aside>
  )
}

/* ---------- total kilometers for a picked date range ---------- */
export function KmRange({ sap, lang = 'en', refreshKey }) {
  const x = COPY[lang] || COPY.en
  const [from, setFrom] = useState(() => shift(todayPH(), -6))
  const [to, setTo] = useState(() => todayPH())
  const [res, setRes] = useState(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  // allow the dates to be picked in any order
  const lo = from <= to ? from : to
  const hi = from <= to ? to : from

  useEffect(() => {
    if (!sap || !from || !to) return
    let dead = false
    ;(async () => {
      setBusy(true); setErr('')
      let all = [], start = 0
      for (;;) {
        const { data, error } = await supabase.from('orders').select('work_date,distance')
          .eq('sap_profile_id', sap).gte('work_date', lo).lte('work_date', hi)
          .order('order_id').range(start, start + 999)
        if (error) { if (!dead) { setErr(error.message); setBusy(false) } return }
        all = all.concat(data || [])
        if (!data || data.length < 1000) break
        start += 1000
      }
      if (dead) return
      setRes({
        km: all.reduce((s, r) => s + Number(r.distance), 0),
        trips: all.length,
        days: new Set(all.map((r) => r.work_date)).size,
      })
      setBusy(false)
    })()
    return () => { dead = true }
  }, [sap, lo, hi, refreshKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const t = todayPH()
  const preset = (a, b) => { setFrom(a); setTo(b) }

  return (
    <section className="card range-card">
      <div className="range-head">
        <span className="ico blue" aria-hidden="true">📍</span>
        <div>
          <h2>{x.title}</h2>
          <p className="muted small">{x.sub}</p>
        </div>
      </div>

      <div className="range-dates">
        <label>{x.from}<input type="date" value={from} max={t} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>{x.to}<input type="date" value={to} max={t} onChange={(e) => setTo(e.target.value)} /></label>
      </div>

      <div className="range-presets">
        <button type="button" className="ghost mini" onClick={() => preset(shift(t, -6), t)}>{x.d7}</button>
        <button type="button" className="ghost mini" onClick={() => preset(shift(t, -29), t)}>{x.d30}</button>
        <button type="button" className="ghost mini" onClick={() => preset(t.slice(0, 8) + '01', t)}>{x.month}</button>
      </div>

      <div className="range-result" aria-live="polite">
        <span className="range-label">{fmt(lo)} – {fmt(hi)}</span>
        <strong className="range-km">
          {busy && !res ? '…' : (res ? res.km : 0).toLocaleString('en-PH', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}
          <small> km</small>
        </strong>
        {res && (
          <div className="range-meta">
            <span>{res.trips} {x.trips}</span>
            <span>{res.days} {x.days}</span>
          </div>
        )}
      </div>

      {err && <p className="err">{err}</p>}
      <p className="muted small">{x.note}</p>
    </section>
  )
}

export const EXTRAS_CSS = `
/* delay notice */
.delay-note{
  display:flex;gap:12px;align-items:flex-start;padding:14px 16px;margin-bottom:14px;
  border-radius:20px;background:rgba(245,165,36,.16);
  border:1px solid rgba(245,165,36,.55);border-left-width:6px;
  box-shadow:var(--shadow);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);
}
.delay-ico{
  flex:none;display:grid;place-items:center;width:40px;height:40px;border-radius:50%;
  background:var(--amber);font-size:20px;animation:delaypulse 2.4s infinite;
}
.delay-note strong{display:block;font-size:15px;margin-bottom:2px}
.delay-note p{margin:0;font-size:14px;line-height:1.5}
@keyframes delaypulse{
  0%{box-shadow:0 0 0 0 rgba(245,165,36,.55)}
  70%{box-shadow:0 0 0 12px rgba(245,165,36,0)}
  100%{box-shadow:0 0 0 0 rgba(245,165,36,0)}
}
@media (prefers-reduced-motion:reduce){.delay-ico{animation:none}}

/* kilometers by date range */
.range-card{gap:12px}
.range-head{display:flex;align-items:center;gap:12px}
.range-head h2{margin:0;font-size:18px}
.range-head p{margin:2px 0 0}
.range-dates{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.range-presets{display:flex;flex-wrap:wrap;gap:8px}
.range-result{
  display:flex;flex-direction:column;gap:2px;padding:16px 18px;border-radius:20px;
  background:var(--grad);color:#fff;box-shadow:0 14px 28px rgba(8,145,178,.3);
}
.range-label{font-size:13px;font-weight:600;opacity:.9}
.range-km{font-size:clamp(34px,10vw,48px);font-weight:800;line-height:1.05;letter-spacing:-.03em}
.range-km small{font-size:.4em;font-weight:700;opacity:.85;letter-spacing:0}
.range-meta{display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;font-weight:600;margin-top:4px}
@media (max-width:340px){.range-dates{grid-template-columns:1fr}}
`