// src/CaptainReport.jsx  (capital C, capital R: Vercel is case-sensitive)
// Admin: captain incentive for ANY dates (past rounds included) + CSV export.
// Reads the orders table directly, so it does not change the current round that drivers see.
// Uses today's team members/captains. Rule: ₱10 per operating member (earned > 0) per day, captain not counted.
import { useEffect, useState } from 'react'
import Papa from 'papaparse'
import { supabase } from './supabase'

const CAPTAIN_RATE = 10
const ROUND_DAYS = 6
const MAX_DAYS = 62

const peso = (n) => '₱' + Number(n || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 })
const todayPH = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA') }
const shortDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })

function listDays(lo, hi) {
  const out = []
  for (let d = lo; d <= hi && out.length < MAX_DAYS; d = addDays(d, 1)) out.push(d)
  return out
}

async function fetchOrders(saps, lo, hi) {
  if (!saps.length) return []
  const all = []
  let start = 0
  for (;;) {
    const { data, error } = await supabase.from('orders').select('sap_profile_id,work_date,pay')
      .in('sap_profile_id', saps).gte('work_date', lo).lte('work_date', hi)
      .order('order_id').range(start, start + 999)
    if (error) throw error
    all.push(...(data || []))
    if (!data || data.length < 1000) break
    start += 1000
  }
  return all
}

function download(csv, name) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
  a.download = name; a.click()
}

export default function CaptainReport() {
  const [teams, setTeams] = useState([])
  const [members, setMembers] = useState([])
  const [profiles, setProfiles] = useState([])
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [orders, setOrders] = useState([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  // load teams once and default the dates to the current round
  useEffect(() => {
    (async () => {
      const [a, b, c] = await Promise.all([
        supabase.from('teams').select('*').order('created_at'),
        supabase.from('team_members').select('*'),
        supabase.from('profiles').select('full_name,sap_profile_id').eq('role', 'driver'),
      ])
      const t = a.data || []
      setTeams(t); setMembers(b.data || []); setProfiles(c.data || [])
      const s = t[0]?.start_date || todayPH()
      setFrom(s); setTo(addDays(s, ROUND_DAYS - 1))
    })()
  }, [])

  const lo = from && to ? (from <= to ? from : to) : ''
  const hi = from && to ? (from <= to ? to : from) : ''
  const saps = members.map((m) => String(m.sap_profile_id))
  const sapKey = saps.join(',')

  useEffect(() => {
    if (!lo || !hi || !saps.length) { setOrders([]); return }
    let dead = false
    ;(async () => {
      setBusy(true); setErr('')
      try {
        const o = await fetchOrders(saps, lo, hi)
        if (!dead) setOrders(o)
      } catch (e) { if (!dead) setErr(e.message || String(e)) }
      if (!dead) setBusy(false)
    })()
    return () => { dead = true }
  }, [lo, hi, sapKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const nameOf = (sap) => profiles.find((p) => String(p.sap_profile_id) === String(sap))?.full_name || String(sap)
  const days = lo && hi ? listDays(lo, hi) : []

  // sap -> date -> earnings
  const earnBy = new Map()
  orders.forEach((o) => {
    const k = String(o.sap_profile_id)
    const m = earnBy.get(k) || new Map()
    m.set(o.work_date, (m.get(o.work_date) || 0) + Number(o.pay))
    earnBy.set(k, m)
  })

  const report = teams.map((tm) => {
    const mem = members.filter((m) => m.team_id === tm.id)
    const cap = mem.find((m) => m.is_captain)
    const nonCap = mem.filter((m) => !m.is_captain)
    const daily = days.map((d) => {
      const ops = nonCap.filter((m) => (earnBy.get(String(m.sap_profile_id))?.get(d) || 0) > 0).length
      return { date: d, ops, bonus: ops * CAPTAIN_RATE }
    })
    const teamEarn = mem.reduce((s, m) => {
      const mm = earnBy.get(String(m.sap_profile_id))
      return s + (mm ? [...mm.entries()].reduce((a, [, v]) => a + v, 0) : 0)
    }, 0)
    return {
      team: tm.name,
      captain: cap ? nameOf(cap.sap_profile_id) : '(no captain)',
      captainSap: cap ? cap.sap_profile_id : '',
      opsDays: daily.reduce((s, d) => s + d.ops, 0),
      incentive: daily.reduce((s, d) => s + d.bonus, 0),
      teamEarn, daily,
    }
  })

  const grand = report.reduce((s, r) => s + r.incentive, 0)

  const exportSummary = () => download(Papa.unparse(report.map((r) => ({
    Team: r.team, Captain: r.captain, 'Captain Sap Id': r.captainSap, From: lo, To: hi,
    'Operating member-days': r.opsDays, 'Rate per member-day': CAPTAIN_RATE,
    'Captain incentive': r.incentive, 'Team earnings': r.teamEarn.toFixed(2),
  }))), `captain_incentives_${lo}_to_${hi}.csv`)

  const exportDaily = () => download(Papa.unparse(report.flatMap((r) => r.daily.map((d) => ({
    Team: r.team, Captain: r.captain, 'Captain Sap Id': r.captainSap, Date: d.date,
    'Operating members': d.ops, 'Captain incentive': d.bonus,
  })))), `captain_incentives_daily_${lo}_to_${hi}.csv`)

  const step = (n) => { setFrom(addDays(lo, n * ROUND_DAYS)); setTo(addDays(hi, n * ROUND_DAYS)) }

  return (
    <section className="card">
      <h2>Captain incentive report</h2>
      <p className="muted small">
        Any dates, including past rounds. {peso(CAPTAIN_RATE)} per operating member per day (captain not counted). Uses the current team members.
      </p>

      <div className="row">
        <label className="date">From<input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
        <label className="date">To<input type="date" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        <button type="button" className="ghost" onClick={() => step(-1)}>◀ Previous {ROUND_DAYS} days</button>
        <button type="button" className="ghost" onClick={() => step(1)}>Next {ROUND_DAYS} days ▶</button>
      </div>

      <div className="row">
        <button type="button" className="primary" disabled={!report.length || busy} onClick={exportSummary}>Export captains (CSV)</button>
        <button type="button" className="ghost" disabled={!report.length || busy} onClick={exportDaily}>Export daily detail (CSV)</button>
      </div>

      {err && <p className="err">Could not load: {err}</p>}

      {busy ? <p className="muted">Loading…</p> : (
        <table className="tbl">
          <thead>
            <tr><th>Team</th><th>Captain</th><th>Operating member-days</th><th>Team earnings</th><th>Incentive</th></tr>
          </thead>
          <tbody>
            {report.map((r) => (
              <tr key={r.team}>
                <td data-label="Team">{r.team}</td>
                <td data-label="Captain">{r.captain}</td>
                <td data-label="Operating member-days">{r.opsDays}</td>
                <td data-label="Team earnings">{peso(r.teamEarn)}</td>
                <td data-label="Incentive" className="earn">{peso(r.incentive)}</td>
              </tr>
            ))}
            {!report.length && <tr className="empty"><td colSpan="5" className="muted">No teams yet.</td></tr>}
            {report.length > 0 && (
              <tr><td colSpan="4"><b>Total ({shortDate(lo)} – {shortDate(hi)})</b></td><td className="earn"><b>{peso(grand)}</b></td></tr>
            )}
          </tbody>
        </table>
      )}
    </section>
  )
}