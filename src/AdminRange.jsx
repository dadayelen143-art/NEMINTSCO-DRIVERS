// src/AdminRange.jsx
// Admin "Report" tab: per-driver totals (days active, orders, total km, earnings) for any date range.
// Uses the SQL function admin_driver_range when it exists (fast); otherwise falls back to
// reading the orders table page by page (works without any SQL, just slower on big ranges).
import { useEffect, useState } from 'react'
import Papa from 'papaparse'
import { supabase } from './supabase'

const todayPH = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
const shift = (iso, days) => {
  const d = new Date(iso + 'T00:00:00')
  d.setDate(d.getDate() + days)
  return d.toLocaleDateString('en-CA')
}
const peso = (n) => '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const km2 = (n) => Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

async function fetchTotals(lo, hi) {
  // 1) fast path: SQL function
  const { data, error } = await supabase.rpc('admin_driver_range', { p_from: lo, p_to: hi })
  if (!error) {
    return (data || []).map((r) => ({
      sap: String(r.sap_profile_id), orders: Number(r.orders), days: Number(r.days), km: Number(r.km), earn: Number(r.earnings),
    }))
  }
  // 2) fallback: read all orders in the range, 1000 rows at a time
  const map = new Map()
  let start = 0
  for (;;) {
    const { data: d, error: e } = await supabase.from('orders').select('sap_profile_id,work_date,distance,pay')
      .gte('work_date', lo).lte('work_date', hi).order('order_id').range(start, start + 999)
    if (e) throw e
    ;(d || []).forEach((o) => {
      const key = String(o.sap_profile_id)
      const r = map.get(key) || { sap: key, orders: 0, km: 0, earn: 0, dates: new Set() }
      r.orders++; r.km += Number(o.distance); r.earn += Number(o.pay); r.dates.add(o.work_date)
      map.set(key, r)
    })
    if (!d || d.length < 1000) break
    start += 1000
  }
  return [...map.values()].map((r) => ({ sap: r.sap, orders: r.orders, days: r.dates.size, km: r.km, earn: r.earn }))
}

export default function AdminRange() {
  const t = todayPH()
  const [from, setFrom] = useState(() => shift(t, -29))
  const [to, setTo] = useState(t)
  const [rows, setRows] = useState([])
  const [people, setPeople] = useState([])
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(true)
  const [err, setErr] = useState('')
  const [tick, setTick] = useState(0)

  const lo = from <= to ? from : to
  const hi = from <= to ? to : from

  useEffect(() => {
    if (!from || !to) return
    let dead = false
    ;(async () => {
      setBusy(true); setErr('')
      try {
        const [agg, p] = await Promise.all([
          fetchTotals(lo, hi),
          supabase.from('profiles').select('full_name,sap_profile_id').eq('role', 'driver'),
        ])
        if (dead) return
        setRows(agg); setPeople(p.data || [])
      } catch (e) {
        if (!dead) setErr(e.message || String(e))
      }
      if (!dead) setBusy(false)
    })()
    return () => { dead = true }
  }, [lo, hi, tick]) // eslint-disable-line react-hooks/exhaustive-deps

  const names = new Map(people.map((p) => [String(p.sap_profile_id), p.full_name || '—']))
  const ranked = [...rows]
    .sort((a, b) => b.km - a.km)
    .map((r, i) => ({ ...r, rank: i + 1, name: names.get(r.sap) || 'Not registered' }))
  const list = ranked.filter((d) => (d.name + d.sap).toLowerCase().includes(q.toLowerCase()))

  const totalKm = ranked.reduce((s, d) => s + d.km, 0)
  const totalOrders = ranked.reduce((s, d) => s + d.orders, 0)
  const totalEarn = ranked.reduce((s, d) => s + d.earn, 0)

  const exportCsv = () => {
    const csv = Papa.unparse(list.map((d) => ({
      Rank: d.rank, 'Sap Profile Id': d.sap, Name: d.name, 'Days active': d.days, Orders: d.orders,
      'Total km': d.km.toFixed(2), Earnings: d.earn.toFixed(2), From: lo, To: hi,
    })))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `drivers_${lo}_to_${hi}.csv`; a.click()
  }

  const preset = (a, b) => { setFrom(a); setTo(b) }
  const monthStart = t.slice(0, 8) + '01'
  const prevMonthEnd = shift(monthStart, -1)
  const prevMonthStart = prevMonthEnd.slice(0, 8) + '01'

  return (
    <>
      <section className="stats four">
        <div className="card stat"><strong>{ranked.length}</strong><span className="muted">Drivers with trips</span></div>
        <div className="card stat"><strong>{km2(totalKm)} km</strong><span className="muted">Total distance</span></div>
        <div className="card stat"><strong>{totalOrders.toLocaleString()}</strong><span className="muted">Total orders</span></div>
        <div className="card stat"><strong>{peso(totalEarn)}</strong><span className="muted">Total earnings</span></div>
      </section>

      <div className="row">
        <label className="date">From<input type="date" value={from} max={t} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="date">To<input type="date" value={to} max={t} onChange={(e) => setTo(e.target.value)} /></label>
        <label className="date grow">Search<input placeholder="Name or ID" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <button className="ghost" onClick={() => setTick((n) => n + 1)}>Refresh</button>
        <button className="ghost" onClick={exportCsv} disabled={!list.length}>Export CSV</button>
      </div>

      <div className="row">
        <button type="button" className="ghost mini" onClick={() => preset(shift(t, -6), t)}>Last 7 days</button>
        <button type="button" className="ghost mini" onClick={() => preset(shift(t, -29), t)}>Last 30 days</button>
        <button type="button" className="ghost mini" onClick={() => preset(monthStart, t)}>This month</button>
        <button type="button" className="ghost mini" onClick={() => preset(prevMonthStart, prevMonthEnd)}>Last month</button>
      </div>

      {err && <p className="card notice">Could not load the report: {err}</p>}

      <section className="card">
        {busy ? <p className="muted">Loading… big date ranges can take a few seconds.</p> : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Rank</th><th>SAP ID</th><th>Name</th>
                <th className="num">Days active</th><th className="num">Orders</th>
                <th className="num">Total km</th><th className="num">Earnings</th>
              </tr>
            </thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.sap}>
                  <td data-label="Rank"><span className={'rank' + (d.rank <= 3 ? ' top' : '')}>{d.rank}</span></td>
                  <td data-label="SAP ID">{d.sap}</td>
                  <td data-label="Name" className="name">{d.name}</td>
                  <td data-label="Days active" className="num">{d.days}</td>
                  <td data-label="Orders" className="num">{d.orders.toLocaleString()}</td>
                  <td data-label="Total km" className="num km">{km2(d.km)} km</td>
                  <td data-label="Earnings" className="num">{peso(d.earn)}</td>
                </tr>
              ))}
              {!list.length && <tr className="empty"><td colSpan="7" className="muted">No records for these dates.</td></tr>}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}

export const RANGE_CSS = `
.rank{
  display:inline-grid;place-items:center;min-width:34px;height:34px;padding:0 8px;border-radius:999px;
  background:var(--pri-l);color:var(--pri);font-weight:800;font-size:14px;
}
.rank.top{background:var(--grad);color:#fff}
.tbl th.num,.tbl td.num{text-align:right}
.tbl td.km{font-weight:800}
@media (max-width:719px){.tbl td.num{text-align:right}}
`