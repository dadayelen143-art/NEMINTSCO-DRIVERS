// src/Teams.jsx  (file name must match exactly: Vercel is case-sensitive)
import { useCallback, useEffect, useId, useState } from 'react'
import Papa from 'papaparse'
import { supabase } from './supabase'

/* ---------- rules ---------- */
const QUOTA = 2500
const DAYS = 6
const MEMBERS_MAX = 10
const CAPTAIN_COUNTS = true
const SHARE = QUOTA * DAYS
const TEAM_TARGET = QUOTA * MEMBERS_MAX * DAYS
const KG_CAPTAIN = 10
const KG_MEMBER = 5
const CAPTAIN_RATE = 10
const OPERATING_MIN = 1700
const HISTORY_START = '2026-11-18' // captain incentive history starts here, in 6-day rounds (Nov 18-23, Nov 24-29, Nov 30-Dec 5, ...). Use '2026-10-28' to include everything.

const peso = (n) => '₱' + Number(n || 0).toLocaleString('en-PH', { maximumFractionDigits: 0 })
const todayPH = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
const addDays = (s, n) => { const d = new Date(s + 'T00:00:00'); d.setDate(d.getDate() + n); return d.toLocaleDateString('en-CA') }
const shortDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString('en-PH', { month: 'short', day: 'numeric' })

const T = {
  en: {
    captain: 'Team Captain',
    capBonus: 'Captain incentive',
    capRule: `${peso(CAPTAIN_RATE)} per operating member (min ${peso(OPERATING_MIN)} earnings), per day.`,
    capOps: (n) => `${n} operating`,
    capRound: 'This round',
    capNone: 'No dates set',
    you: 'You',
    round: 'Round',
    yourShare: 'Your share',
    teamSack: 'Team sack',
    dayOf: (d) => `Day ${d} of ${DAYS}`,
    teamDone: (kg) => `Target reached! ${kg} kg of rice unlocked.`,
    needMore: (left, per, d) => `${left} to go. About ${per} a day for the last ${d} day${d > 1 ? 's' : ''}.`,
    ended: (e) => `Round ended. Target not reached.`,
    notStarted: 'Round starts soon.',
    of: 'earned',
    open: 'See team',
    roster: 'Team members',
    riceFor: (kg) => `🍚 ${kg} kg rice for you`,
    sayStart: 'Help me fill up! 🥺',
    sayHalf: 'Halfway there! Keep going! 💪',
    sayClose: (left) => `So close! Only ${left} more! 🤩`,
    sayDone: (kg) => `Yay! ${kg} kg of rice is yours! 🎉`,
    sayMiss: 'We fill it next round! 💛',
    rule: `The team earns ${peso(TEAM_TARGET)} together in ${DAYS} days.`,
    history: 'Past Incentive History',
  },
  tl: {
    captain: 'Team Captain',
    capBonus: 'Insentibo ng Captain',
    capRule: `${peso(CAPTAIN_RATE)} kada operating na miyembro (min ${peso(OPERATING_MIN)} kita), kada araw.`,
    capOps: (n) => `${n} operating`,
    capRound: 'Ngayong round',
    capNone: 'Walang petsa',
    you: 'Ikaw',
    round: 'Round',
    yourShare: 'Bahagi mo',
    teamSack: 'Sako ng team',
    dayOf: (d) => `Araw ${d} ng ${DAYS}`,
    teamDone: (kg) => `Naabot ang target! Bukas na ang ${kg} kg na bigas.`,
    needMore: (left, per, d) => `${left} na lang.`,
    ended: (e) => `Tapos na ang round.`,
    notStarted: 'Malapit nang magsimula.',
    of: 'kita',
    open: 'Tingnan ang team',
    roster: 'Mga miyembro',
    riceFor: (kg) => `🍚 ${kg} kg na bigas`,
    sayStart: 'Tulungan mo akong mapuno! 🥺',
    sayHalf: 'Halfway na! Tuloy lang! 💪',
    sayClose: (left) => `Malapit na! ${left} na lang! 🤩`,
    sayDone: (kg) => `Yehey! Iyo na ang ${kg} kg! 🎉`,
    sayMiss: 'Mapupuno natin sa susunod! 💛',
    rule: `Kikita ang team ng ${peso(TEAM_TARGET)} sa loob ng ${DAYS} araw.`,
    history: 'Kasaysayan ng Insentibo',
  },
  ceb: {
    captain: 'Team Captain',
    capBonus: 'Insentibo sa Captain',
    capRule: `${peso(CAPTAIN_RATE)} kada operating nga miyembro (min ${peso(OPERATING_MIN)} kita), kada adlaw.`,
    capOps: (n) => `${n} operating`,
    capRound: 'Ning round',
    capNone: 'Walay petsa',
    you: 'Ikaw',
    round: 'Round',
    yourShare: 'Imong bahin',
    teamSack: 'Sako sa team',
    dayOf: (d) => `Adlaw ${d} sa ${DAYS}`,
    teamDone: (kg) => `Naabot ang target!`,
    needMore: (left, per, d) => `${left} na lang.`,
    ended: (e) => `Human na ang round.`,
    notStarted: 'Magsugod dayon.',
    of: 'kita',
    open: 'Tan-awa ang team',
    roster: 'Mga miyembro',
    riceFor: (kg) => `🍚 ${kg} kg nga bugas`,
    sayStart: 'Tabangi ko nga mapuno! 🥺',
    sayHalf: 'Tunga na! Padayon! 💪',
    sayClose: (left) => `Hapit na! ${left} na lang! 🤩`,
    sayDone: (kg) => `Yehey! Imo na ang ${kg} kg! 🎉`,
    sayMiss: 'Mapuno nato sa sunod! 💛',
    rule: `Ang team mangita og ${peso(TEAM_TARGET)} sulod sa ${DAYS} ka adlaw.`,
    history: 'Kasaysayan sa Insentibo',
  },
}

/* ---------- data ---------- */
// Rice (team progress, shares, roster dots) uses ONLY the current round's 6 days.
// Captain history uses EVERY uploaded day, grouped into 6-day rounds.
function buildTeam(rows) {
  if (!rows || !rows.length) return null
  const today = todayPH()
  const start = rows[0].start_date
  const end = addDays(start, DAYS - 1)
  const inRound = (d) => d >= start && d <= end

  const by = new Map()
  rows.forEach((r) => {
    if (!by.has(r.sap_profile_id)) {
      by.set(r.sap_profile_id, { sap: r.sap_profile_id, name: r.full_name || r.sap_profile_id, isCaptain: r.is_captain, days: [] })
    }
    const earn = Number(r.earn)
    const hit = earn >= QUOTA
    const date = r.work_date
    const state = hit ? 'hit' : date < today ? 'miss' : date === today ? 'today' : 'future'
    by.get(r.sap_profile_id).days.push({ date, earn, hit, state })
  })

  const members = [...by.values()].map((m) => {
    const allDays = [...m.days].sort((a, b) => (a.date < b.date ? -1 : 1))
    const days = allDays.filter((d) => inRound(d.date))
    const earn = days.reduce((s, d) => s + d.earn, 0)
    return { ...m, allDays, days, earn, share: Math.min(1, earn / SHARE), hits: days.filter((d) => d.hit).length }
  })

  const totalEarn = members.filter((m) => CAPTAIN_COUNTS || !m.isCaptain).reduce((s, m) => s + m.earn, 0)
  const first = members[0].days
  const daysLeft = first.filter((d) => d.date >= today).length
  const left = Math.max(0, TEAM_TARGET - totalEarn)

  // captain incentive history: continuous timeline over all uploaded data
  const nonCap = members.filter((m) => !m.isCaptain)
  const allDates = members.flatMap((m) => m.allDays.map((d) => d.date)).sort()
  const latestDate = allDates[allDates.length - 1] || today
  const lastData = latestDate > today ? latestDate : today
  const spanDays = Math.max(1, Math.round((new Date(lastData + 'T00:00:00') - new Date(HISTORY_START + 'T00:00:00')) / 86400000) + 1)
  const totalDays = Math.ceil(spanDays / DAYS) * DAYS // finish the last round so it shows all 6 days

  const captainDays = []
  if (lastData >= HISTORY_START) {
    for (let i = 0; i < totalDays; i++) {
      const dateStr = addDays(HISTORY_START, i)
      const ops = nonCap.filter((m) => {
        const dayData = m.allDays.find((d) => d.date === dateStr)
        return dayData && dayData.earn >= OPERATING_MIN
      }).length
      captainDays.push({ date: dateStr, ops, bonus: ops * CAPTAIN_RATE, future: dateStr > today })
    }
  }
  const captainTotal = captainDays.reduce((s, d) => s + d.bonus, 0)

  const rounds = []
  for (let i = 0; i < captainDays.length; i += DAYS) {
    const chunk = captainDays.slice(i, i + DAYS)
    if (chunk.length) {
      rounds.push({
        roundNo: rounds.length + 1,
        start: chunk[0].date,
        end: chunk[chunk.length - 1].date,
        days: chunk,
        total: chunk.reduce((sum, d) => sum + d.bonus, 0),
      })
    }
  }

  return {
    id: rows[0].team_id,
    name: rows[0].team_name,
    start, end, members, totalEarn, left, captainDays, captainTotal, rounds,
    pct: Math.min(1, totalEarn / TEAM_TARGET),
    reached: totalEarn >= TEAM_TARGET,
    ended: today > end,
    daysLeft,
    perDay: daysLeft ? Math.ceil(left / daysLeft) : 0,
    dayNo: first.filter((d) => d.date <= today).length,
  }
}

function useAllTeamsData(tick = 0) {
  const [teamsData, setTeamsData] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const { data: teams } = await supabase.from('teams').select('*').order('created_at')
    if (!teams) return setLoading(false)

    let firstErr = ''
    const promises = teams.map(async (tm) => {
      const { data, error } = await supabase.rpc('team_daily', { p_team_id: tm.id })
      if (error && !firstErr) firstErr = error.message
      let built = null
      try { built = buildTeam(data) } catch (e) { if (!firstErr) firstErr = e.message }
      return { id: tm.id, data: built }
    })

    const results = await Promise.all(promises)
    const dict = {}
    results.forEach((res) => { if (res.data) dict[res.id] = res.data })

    setTeamsData(dict)
    setError(firstErr)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 60000)
    return () => clearInterval(t)
  }, [load, tick])

  return { teamsData, loading, error, reload: load }
}

/** For drivers: finds their team (if any) and its progress. */
export function useMyTeam() {
  const [team, setTeam] = useState(null)

  const load = useCallback(async () => {
    const { data: id } = await supabase.rpc('my_team_id')
    if (!id) return setTeam(null)
    const { data } = await supabase.rpc('team_daily', { p_team_id: id })
    setTeam(buildTeam(data))
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 60000)
    return () => clearInterval(t)
  }, [load])

  return team
}

/* ---------- illustration: rice sack that fills up ---------- */
const SACK = 'M40 14 L60 14 L62 26 C80 36 92 62 88 88 C86 106 74 112 50 112 C26 112 14 106 12 88 C8 62 20 36 38 26 Z'

// mood: 'happy' | 'sad' | 'wow'
export function RiceSack({ pct = 0, label = '', size = 96, mood = 'happy' }) {
  const id = useId().replace(/:/g, '')
  const p = Math.max(0, Math.min(1, pct))
  return (
    <svg className={'sack' + (p >= 1 ? ' full' : '')} width={size} height={size * 1.15} viewBox="0 0 100 120" role="img" aria-label={`${Math.round(p * 100)}%`}>
      <defs><clipPath id={id}><path d={SACK} /></clipPath></defs>
      <path d={SACK} fill="var(--sack-empty)" />
      <g clipPath={`url(#${id})`}>
        <g style={{ transform: `translateY(${(1 - p) * 98}px)`, transition: 'transform .9s cubic-bezier(.3,1.25,.5,1)' }}>
          <rect x="0" y="14" width="100" height="112" fill="var(--sack-rice)" />
          <ellipse cx="50" cy="15" rx="46" ry="4" fill="var(--sack-rice-top)" />
          <circle cx="30" cy="60" r="2" fill="var(--sack-grain)" /><circle cx="64" cy="48" r="2" fill="var(--sack-grain)" />
          <circle cx="44" cy="92" r="2" fill="var(--sack-grain)" /><circle cx="72" cy="86" r="2" fill="var(--sack-grain)" />
          <circle cx="24" cy="86" r="2" fill="var(--sack-grain)" />
        </g>
      </g>
      <path d={SACK} fill="none" stroke="var(--sack-line)" strokeWidth="3" strokeLinejoin="round" />
      <path d="M36.5 27 Q50 34 63.5 27" fill="none" stroke="var(--sack-rope)" strokeWidth="4" strokeLinecap="round" />
      <path d="M40 14 Q36 6 33 9 M60 14 Q64 6 67 9" fill="none" stroke="var(--sack-line)" strokeWidth="3" strokeLinecap="round" />
      {label && (<><rect x="27" y="56" width="46" height="24" rx="8" fill="rgba(255,255,255,.92)" /><text x="50" y="73" textAnchor="middle" fontSize="14" fontWeight="800" fill="#6B4A1B">{label}</text></>)}
      <circle cx="40" cy="95" r="2.4" fill="#6B4A1B" /><circle cx="60" cy="95" r="2.4" fill="#6B4A1B" />
      <path d={mood === 'sad' ? 'M45 103 Q50 98 55 103' : mood === 'wow' ? 'M46 99 Q50 109 54 99 Z' : 'M45 99 Q50 104 55 99'}
        fill={mood === 'wow' ? '#6B4A1B' : 'none'} stroke="#6B4A1B" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {mood !== 'sad' && <><ellipse cx="33" cy="100" rx="4" ry="2.5" fill="#FF8FA3" opacity=".55" /><ellipse cx="67" cy="100" rx="4" ry="2.5" fill="#FF8FA3" opacity=".55" /></>}
      {p >= 1 && <text x="82" y="28" fontSize="16" className="spark">✨</text>}
    </svg>
  )
}

function DayDots({ days }) {
  return (
    <span className="dots" role="list">
      {days.map((d, i) => (
        <i key={d.date} role="listitem" className={'dot-' + d.state} title={`${shortDate(d.date)} · ${peso(d.earn)}`}>
          {d.state === 'hit' ? '✓' : i + 1}
        </i>
      ))}
    </span>
  )
}

export function CaptainBadge({ lang = 'en' }) {
  const t = T[lang] || T.en
  return <span className="cap-badge"><span aria-hidden="true">👑</span> {t.captain}</span>
}

/* ---------- roster (shared by driver + admin) ---------- */
function Roster({ team, mySap, lang, actions }) {
  const t = T[lang] || T.en
  return (
    <ul className="roster">
      {team.members.map((m) => (
        <li key={m.sap} className={'mrow' + (m.sap === mySap ? ' me' : '')}>
          <RiceSack pct={m.share} size={40} />
          <div className="minfo">
            <b>
              {m.name}
              {m.isCaptain && <span className="cap-badge sm"><span aria-hidden="true">👑</span> {t.captain}</span>}
              {m.sap === mySap && <span className="you-tag">{t.you}</span>}
            </b>
            <DayDots days={m.days} />
          </div>
          <span className="mcount">{peso(m.earn)}</span>
          {actions && <div className="mact">{actions(m)}</div>}
        </li>
      ))}
    </ul>
  )
}

function TeamProgress({ team, lang }) {
  const t = T[lang] || T.en
  return (
    <div className="tgoal-wrap">
      <span className="tgoal">{peso(team.totalEarn)} <span className="muted small">/ {peso(TEAM_TARGET)} {t.of}</span></span>
    </div>
  )
}

function TeamSacks({ team, me, lang }) {
  const t = T[lang] || T.en
  const kg = me?.isCaptain ? KG_CAPTAIN : KG_MEMBER
  return (
    <div className="sacks">
      <figure>
        <RiceSack pct={team.pct} label={me ? `${kg}kg` : 'TEAM'} size={124} />
        <figcaption><b>{t.teamSack}</b><span className="muted small">{Math.round(team.pct * 100)}%</span></figcaption>
      </figure>
      {me && (
        <figure>
          <RiceSack pct={me.share} size={84} />
          <figcaption><b>{t.yourShare}</b><span className="muted small">{peso(me.earn)} / {peso(SHARE)}</span></figcaption>
        </figure>
      )}
    </div>
  )
}

function statusLine(team, me, lang) {
  const t = T[lang] || T.en
  const kg = me?.isCaptain ? KG_CAPTAIN : KG_MEMBER
  if (team.reached) return { tone: 'good', text: t.teamDone(kg) }
  if (!team.dayNo) return { tone: '', text: t.notStarted }
  if (team.ended) return { tone: 'bad', text: t.ended(peso(team.totalEarn)) }
  return { tone: '', text: t.needMore(peso(team.left), peso(team.perDay), team.daysLeft) }
}

/* ---------- captain incentive history (rounds) ---------- */
function CaptainHistory({ team, lang }) {
  const t = T[lang] || T.en
  const rounds = team.rounds || []
  const [activeIdx, setActiveIdx] = useState(rounds.length - 1) // default: latest round

  useEffect(() => {
    setActiveIdx(rounds.length - 1)
  }, [rounds.length])

  if (!rounds.length) return null
  const activeRound = rounds[activeIdx] || rounds[0]

  return (
    <section className="card team" style={{ marginTop: 20 }}>
      <div className="team-head" style={{ borderBottom: '1px solid var(--edge)', paddingBottom: 10, marginBottom: 14 }}>
        <div>
          <h2>👑 {t.history}</h2>
          <span className="muted small">Review past rounds and operating bonuses.</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '8px' }}>
          {rounds.map((r, i) => (
            <button
              key={i}
              type="button"
              className={`mini ${i === activeIdx ? 'primary' : 'ghost'}`}
              onClick={() => setActiveIdx(i)}
              style={{ whiteSpace: 'nowrap' }}
            >
              R{r.roundNo}: {shortDate(r.start)} - {shortDate(r.end)}
            </button>
          ))}
        </div>

        <div style={{ background: 'var(--glass)', borderRadius: '12px', padding: '14px', border: '1px solid var(--edge)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '14px', marginBottom: '10px' }}>
            <span>Round {activeRound.roundNo} ({shortDate(activeRound.start)} – {shortDate(activeRound.end)})</span>
            <span style={{ color: 'var(--green)' }}>{peso(activeRound.total)}</span>
          </div>
          <ul className="cb-days" style={{ margin: 0 }}>
            {activeRound.days.map((d) => (
              <li key={d.date} className={d.future ? 'future' : ''} style={{ padding: '8px 10px', fontSize: '13px' }}>
                <span>{shortDate(d.date)} · {d.future ? '–' : t.capOps(d.ops)}</span>
                <b>{d.future ? '–' : peso(d.bonus)}</b>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/* ---------- driver: cute sack hero at the top of Home ---------- */
export function TeamSackHero({ team, mySap, lang, onOpen }) {
  const t = T[lang] || T.en
  const me = team.members.find((m) => m.sap === mySap)
  const kg = me?.isCaptain ? KG_CAPTAIN : KG_MEMBER
  const pct = Math.round(team.pct * 100)
  const mood = team.reached ? 'wow' : team.pct < 0.3 ? 'sad' : 'happy'
  const say = team.reached ? t.sayDone(kg)
    : team.ended ? t.sayMiss
      : team.pct >= 0.8 ? t.sayClose(peso(team.left))
        : team.pct >= 0.5 ? t.sayHalf
          : t.sayStart
  return (
    <section className={'card sack-hero' + (team.reached ? ' done' : '')}>
      <span className="hero-deco d1" aria-hidden="true">🌾</span>
      <span className="hero-deco d2" aria-hidden="true">🌾</span>
      <span className="hero-deco d3" aria-hidden="true">✨</span>
      <div className="sack-wrap">
        <RiceSack pct={team.pct} label={`${kg}kg`} size={128} mood={mood} />
      </div>
      <div className="sh-copy">
        <span className="sh-team">
          {team.name} · {team.dayNo ? t.dayOf(Math.min(DAYS, team.dayNo)) : t.notStarted}
        </span>
        <div className="bubble">{say}</div>
        <div className="sh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow={pct}>
          <i style={{ width: pct + '%' }} />
        </div>
        <div className="sh-nums"><b>{peso(team.totalEarn)}</b><span>/ {peso(TEAM_TARGET)} · {pct}%</span></div>
        <span className="sh-rice">{t.riceFor(kg)}</span>
        <button type="button" className="ghost mini" onClick={onOpen}>{t.open}</button>
      </div>
    </section>
  )
}

/* ---------- driver: full Team tab ---------- */
export function TeamTab({ team, mySap, lang }) {
  const t = T[lang] || T.en
  const me = team.members.find((m) => m.sap === mySap)
  const st = statusLine(team, me, lang)
  return (
    <>
      <section className="card team">
        <div className="team-head">
          <div>
            <h2>{team.name}</h2>
            <span className="muted small">{t.round}: {shortDate(team.start)} – {shortDate(team.end)}</span>
          </div>
          {me?.isCaptain && <CaptainBadge lang={lang} />}
        </div>
        <TeamSacks team={team} me={me} lang={lang} />
        <TeamProgress team={team} lang={lang} />
        <p className={'status ' + st.tone}>{st.text}</p>
        <p className="muted small">{t.rule}</p>

        <h3 className="roster-title">{t.roster}</h3>
        <Roster team={team} mySap={mySap} lang={lang} />
      </section>

      {/* captain incentive history: captain only */}
      {me?.isCaptain && <CaptainHistory team={team} lang={lang} />}
    </>
  )
}

/* ================= ADMIN ================= */
const downloadCSV = (teamName, captainDays) => {
  const headers = ['Date', 'Operating Members', 'Incentive Amount (PHP)']
  const rows = captainDays.map((d) => [d.date, d.future ? 0 : d.ops, d.future ? 0 : d.bonus])
  const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', `${teamName.replace(/\s+/g, '_')}_Captain_Incentive.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

const captainName = (team) => team.members.find((m) => m.isCaptain)?.name || '(no captain)'

const saveCsv = (rows, filename) => {
  const blob = new Blob([Papa.unparse(rows)], { type: 'text/csv;charset=utf-8;' })
  const link = document.createElement('a')
  link.href = URL.createObjectURL(blob)
  link.setAttribute('download', filename)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

// daily detail for every team / captain
const downloadAllTeamsCSV = (teamsData) => {
  const rows = []
  Object.values(teamsData).forEach((team) => {
    if (!team) return
    team.captainDays.forEach((d) => {
      rows.push({
        Team: team.name, Captain: captainName(team), Date: d.date,
        'Operating Members': d.future ? 0 : d.ops, 'Incentive Amount (PHP)': d.future ? 0 : d.bonus,
      })
    })
  })
  saveCsv(rows, 'All_Teams_Captain_Incentives_Daily.csv')
}

/* ---------- admin: past incentives of every captain, by round ---------- */
function AdminCaptainSummary({ teamsData }) {
  const teams = Object.values(teamsData).filter(Boolean)
  const nRounds = Math.max(0, ...teams.map((t) => t.rounds.length))
  const [sel, setSel] = useState('all') // 'all' or a round index
  if (!teams.length || !nRounds) return null

  const meta = Array.from({ length: nRounds }, (_, i) => {
    const r = teams.find((t) => t.rounds[i]).rounds[i]
    return { i, start: r.start, end: r.end, label: `R${i + 1}: ${shortDate(r.start)} - ${shortDate(r.end)}` }
  })
  const visible = sel === 'all' ? meta : [meta[Number(sel)]].filter(Boolean)

  const cell = (t, i) => {
    const r = t.rounds[i]
    return {
      total: r ? r.total : 0,
      ops: r ? r.days.reduce((s, d) => s + (d.future ? 0 : d.ops), 0) : 0,
    }
  }
  const rows = teams.map((t) => {
    const per = visible.map((m) => cell(t, m.i))
    return { team: t.name, captain: captainName(t), per, total: per.reduce((s, c) => s + c.total, 0) }
  })
  const grand = rows.reduce((s, r) => s + r.total, 0)

  const exportSummary = () => {
    const out = []
    teams.forEach((t) => visible.forEach((m) => {
      const c = cell(t, m.i)
      out.push({
        Team: t.name, Captain: captainName(t), Round: `R${m.i + 1}`, From: m.start, To: m.end,
        'Operating member-days': c.ops, 'Incentive (PHP)': c.total,
      })
    }))
    saveCsv(out, sel === 'all' ? 'Captain_Incentives_All_Rounds.csv' : `Captain_Incentives_R${Number(sel) + 1}.csv`)
  }

  return (
    <section className="card team">
      <div className="team-head">
        <div>
          <h2>👑 Captain incentives by round</h2>
          <span className="muted small">{peso(CAPTAIN_RATE)} per operating member (min {peso(OPERATING_MIN)}) per day. Past and current rounds.</span>
        </div>
      </div>

      <div className="row">
        <label className="date">Round
          <select value={sel} onChange={(e) => setSel(e.target.value)}>
            <option value="all">All rounds</option>
            {meta.map((m) => <option key={m.i} value={m.i}>{m.label}</option>)}
          </select>
        </label>
        <button type="button" className="primary" onClick={exportSummary}>Export captains (CSV)</button>
        <button type="button" className="ghost" onClick={() => downloadAllTeamsCSV(teamsData)}>Export daily detail (CSV)</button>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <table className="tbl">
          <thead>
            <tr>
              <th>Team</th><th>Captain</th>
              {visible.map((m) => <th key={m.i} className="num">{m.label}</th>)}
              <th className="num">Total</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.team}>
                <td data-label="Team">{r.team}</td>
                <td data-label="Captain">{r.captain}</td>
                {r.per.map((c, k) => <td key={k} data-label={visible[k].label} className="num">{peso(c.total)}</td>)}
                <td data-label="Total" className="num earn"><b>{peso(r.total)}</b></td>
              </tr>
            ))}
            <tr>
              <td colSpan={2 + visible.length}><b>All captains</b></td>
              <td className="num earn"><b>{peso(grand)}</b></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  )
}

function TeamAdminCard({ t: tm, team, mems, free, drivers, reload, setNotice }) {
  const [add, setAdd] = useState('')
  const nameOf = (sap) => drivers.find((d) => d.sap_profile_id === sap)?.full_name || sap
  const memberCount = mems.filter((m) => !m.is_captain).length
  const full = memberCount >= MEMBERS_MAX

  const run = async (p, ok) => {
    const { error } = await p
    if (error) return setNotice('Failed: ' + error.message)
    if (ok) setNotice(ok)
    reload()
  }

  const addMember = () => add && run(supabase.from('team_members').insert({ team_id: tm.id, sap_profile_id: add }), 'Member added.').then(() => setAdd(''))
  const remove = (sap) => window.confirm(`Remove ${nameOf(sap)} from ${tm.name}?`) && run(supabase.from('team_members').delete().eq('sap_profile_id', sap), 'Member removed.')
  const makeCaptain = async (sap) => {
    const a = await supabase.from('team_members').update({ is_captain: false }).eq('team_id', tm.id)
    if (a.error) return setNotice('Failed: ' + a.error.message)
    run(supabase.from('team_members').update({ is_captain: true }).eq('sap_profile_id', sap), `${nameOf(sap)} is now the captain.`)
  }
  const delTeam = () => window.confirm(`Delete team "${tm.name}"?`) && run(supabase.from('teams').delete().eq('id', tm.id), 'Team deleted.')

  return (
    <section className="card team">
      <div className="team-head">
        <div>
          <h2>{tm.name}</h2>
          <span className="muted small">{memberCount}/{MEMBERS_MAX} members + captain{team ? ` · ${shortDate(team.start)} – ${shortDate(team.end)}` : ''}</span>
          {team && (
            <div className="tgoal">
              {peso(team.totalEarn)} <span className="muted small">/ {peso(TEAM_TARGET)} · {team.reached ? 'target reached 🎉' : `${peso(team.left)} to go`}</span>
            </div>
          )}
        </div>
        {team && <RiceSack pct={team.pct} label="TEAM" size={64} />}
      </div>

      {!team && <p className="muted small">No data for this team yet. Check the team_daily SQL function and the round dates.</p>}

      {team && (
        <details className="cb-det">
          <summary style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>👑 Captain incentive · {peso(team.captainTotal)}</span>
            <button type="button" className="mini ghost" onClick={(e) => { e.preventDefault(); downloadCSV(tm.name, team.captainDays) }}>Export CSV</button>
          </summary>
          <CaptainHistory team={team} lang="en" />
        </details>
      )}

      {team && (
        <Roster team={team} lang="en" actions={(m) => (
          <>
            {!m.isCaptain && <button type="button" className="mini ghost" onClick={() => makeCaptain(m.sap)}>👑 Captain</button>}
            <button type="button" className="mini ghost-del" onClick={() => remove(m.sap)}>Remove</button>
          </>
        )} />
      )}

      <div className="row">
        <label className="date grow">Add member
          <select value={add} onChange={(e) => setAdd(e.target.value)} disabled={full}>
            <option value="">{full ? 'Team is full' : 'Choose a driver…'}</option>
            {free.map((d) => <option key={d.sap_profile_id} value={d.sap_profile_id}>{d.full_name || d.sap_profile_id}</option>)}
          </select>
        </label>
        <button type="button" className="primary" disabled={!add || full} onClick={addMember}>Add</button>
      </div>
      <div className="row end">
        <button type="button" className="del ghost-del" onClick={delTeam}>Delete team</button>
      </div>
    </section>
  )
}

export function AdminTeams() {
  const [teams, setTeams] = useState([])
  const [members, setMembers] = useState([])
  const [drivers, setDrivers] = useState([])
  const [loading, setLoading] = useState(true)
  const [tick, setTick] = useState(0)
  const [notice, setNotice] = useState('')
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ name: '', captain: '', picks: [] })
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const roundStart = teams[0]?.start_date || null // one shared round for every team
  const [startInput, setStartInput] = useState(todayPH())

  const { teamsData, loading: teamsLoading, error: dataError } = useAllTeamsData(tick)

  useEffect(() => { if (roundStart) setStartInput(roundStart) }, [roundStart])

  const reload = useCallback(async () => {
    setLoading(true)
    const [a, b, c] = await Promise.all([
      supabase.from('teams').select('*').order('created_at'),
      supabase.from('team_members').select('*'),
      supabase.from('profiles').select('full_name,sap_profile_id').eq('role', 'driver').order('full_name'),
    ])
    setTeams(a.data || []); setMembers(b.data || []); setDrivers(c.data || [])
    setLoading(false); setTick((n) => n + 1)
  }, [])
  useEffect(() => { reload() }, [reload])

  const saveRound = async (date) => {
    const { error } = await supabase.from('teams').update({ start_date: date }).not('id', 'is', null)
    if (error) return setNotice('Failed: ' + error.message)
    setNotice(`All teams now run ${shortDate(date)} – ${shortDate(addDays(date, DAYS - 1))}.`)
    reload()
  }

  const taken = new Set(members.map((m) => m.sap_profile_id))
  const free = drivers.filter((d) => d.sap_profile_id && !taken.has(d.sap_profile_id))
  const pickable = free.filter((d) => d.sap_profile_id !== form.captain &&
    ((d.full_name || '') + d.sap_profile_id).toLowerCase().includes(q.toLowerCase()))
  const count = form.picks.length

  const toggle = (sap) => setForm((f) => {
    if (f.picks.includes(sap)) return { ...f, picks: f.picks.filter((x) => x !== sap) }
    if (f.picks.length >= MEMBERS_MAX) return f
    return { ...f, picks: [...f.picks, sap] }
  })
  const setCaptain = (sap) => setForm((f) => ({ ...f, captain: sap, picks: f.picks.filter((x) => x !== sap) }))

  const create = async (e) => {
    e.preventDefault()
    if (!form.captain) return setNotice('Choose a team captain first.')
    setBusy(true); setNotice('')
    const { data: t, error } = await supabase.from('teams').insert({ name: form.name.trim(), start_date: teams.length ? roundStart : startInput }).select().single()
    if (error) { setBusy(false); return setNotice('Could not create team: ' + error.message) }
    const rows = [{ team_id: t.id, sap_profile_id: form.captain, is_captain: true },
      ...form.picks.map((sap) => ({ team_id: t.id, sap_profile_id: sap, is_captain: false }))]
    const { error: e2 } = await supabase.from('team_members').insert(rows)
    if (e2) {
      await supabase.from('teams').delete().eq('id', t.id)
      setBusy(false); return setNotice('Could not add members: ' + e2.message)
    }
    setBusy(false); setOpen(false)
    setForm({ name: '', captain: '', picks: [] }); setQ('')
    setNotice(`Team "${t.name}" created with ${rows.length} drivers.`)
    reload()
  }

  return (
    <>
      <section className="rules">
        <div><b>{MEMBERS_MAX}</b><span>members per team, plus the captain</span></div>
        <div><b>{peso(QUOTA)}</b><span>per driver, per day, as the guide for {DAYS} days</span></div>
        <div><b>{peso(TEAM_TARGET)}</b><span>team total over {DAYS} days unlocks the rice. Any member can cover for others.</span></div>
        <div><b>{KG_CAPTAIN} / {KG_MEMBER} kg</b><span>rice for the captain / each member</span></div>
        <div><b>{peso(CAPTAIN_RATE)}</b><span>captain bonus per operating member, per day (up to {peso(CAPTAIN_RATE * MEMBERS_MAX)} a day)</span></div>
      </section>

      <section className="card round-card">
        <div>
          <h2>Current round</h2>
          <span className="muted small">
            {roundStart
              ? `${shortDate(roundStart)} – ${shortDate(addDays(roundStart, DAYS - 1))} · applies to every team`
              : 'No teams yet. New teams will start on the date below.'}
          </span>
        </div>
        <div className="row">
          <label className="date">Round starts<input type="date" value={startInput} onChange={(e) => setStartInput(e.target.value)} /></label>
          <button type="button" className="ghost" disabled={!roundStart || startInput === roundStart} onClick={() => saveRound(startInput)}>Save for all teams</button>
          <button type="button" className="primary" disabled={!roundStart}
            onClick={() => window.confirm(`Start the next round on ${shortDate(addDays(roundStart, DAYS))} for all teams?`) && saveRound(addDays(roundStart, DAYS))}>
            Start next round
          </button>
        </div>
      </section>

      <div className="row">
        <button type="button" className="primary" onClick={() => setOpen((o) => !o)}>{open ? 'Close' : '+ New team'}</button>
        <button type="button" className="ghost" onClick={() => downloadAllTeamsCSV(teamsData)}>Export daily detail</button>
        <button type="button" className="ghost" onClick={reload}>Refresh</button>
      </div>

      {notice && <p className="card notice">{notice}</p>}
      {dataError && <p className="card notice">Could not load team data (team_daily): {dataError}</p>}

      {!teamsLoading && <AdminCaptainSummary teamsData={teamsData} />}

      {open && (
        <form className="card team" onSubmit={create}>
          <h2>New team</h2>
          <div className="row">
            <label className="grow">Team name<input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          </div>
          <label>Team captain 👑
            <select value={form.captain} onChange={(e) => setCaptain(e.target.value)} required>
              <option value="">Choose a driver…</option>
              {free.map((d) => <option key={d.sap_profile_id} value={d.sap_profile_id}>{d.full_name || d.sap_profile_id}</option>)}
            </select>
          </label>
          <label>Members ({count}/{MEMBERS_MAX}, not counting the captain)
            <input placeholder="Search name or ID" value={q} onChange={(e) => setQ(e.target.value)} />
          </label>
          <ul className="pick-list">
            {pickable.map((d) => {
              const on = form.picks.includes(d.sap_profile_id)
              return (
                <li key={d.sap_profile_id}>
                  <label className="pick">
                    <input type="checkbox" checked={on} disabled={!on && count >= MEMBERS_MAX} onChange={() => toggle(d.sap_profile_id)} />
                    <span>{d.full_name || '—'}</span><small className="muted">{d.sap_profile_id}</small>
                  </label>
                </li>
              )
            })}
            {!pickable.length && <li className="muted small">No free drivers match. Drivers already in a team are hidden.</li>}
          </ul>
          <div className="row end">
            <button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button>
            <button className="primary" disabled={busy}>{busy ? 'Creating…' : 'Create team'}</button>
          </div>
        </form>
      )}

      {loading || teamsLoading ? <p className="muted">Loading teams…</p> : !teams.length && !open ? (
        <p className="card muted">No teams yet. Tap “+ New team” to pick a captain and their members.</p>
      ) : teams.map((tm) => (
        <TeamAdminCard key={tm.id} t={tm} team={teamsData[tm.id]} reload={reload} setNotice={setNotice}
          mems={members.filter((m) => m.team_id === tm.id)} free={free} drivers={drivers} />
      ))}
    </>
  )
}

/* ---------- styles: render once in App: <style>{TEAM_CSS}</style> ---------- */
export const TEAM_CSS = `
.team,.sack-hero{
  --sack-empty:#EFE7D6;--sack-rice:#FFD978;--sack-rice-top:#FFE9A8;--sack-grain:#E9B84A;
  --sack-line:#B98A4A;--sack-rope:#8A5A24;
}
:root[data-theme='dark'] .team,:root[data-theme='dark'] .sack-hero{--sack-empty:rgba(255,255,255,.08);--sack-line:#D9A862;--sack-rope:#C98A3E}
.sack{display:block;flex:none;overflow:visible}
.sack.full{animation:sackpop .7s ease-out 1}
.spark{animation:twinkle 1.6s ease-in-out infinite}
@keyframes sackpop{0%{transform:scale(1)}40%{transform:scale(1.1) rotate(-3deg)}70%{transform:scale(.97) rotate(2deg)}100%{transform:scale(1)}}
@keyframes twinkle{50%{opacity:.25}}

.cap-badge{
  display:inline-flex;align-items:center;gap:6px;align-self:flex-start;
  background:linear-gradient(135deg,#FFD66B,#F5A524);color:#4A3200;border-radius:999px;
  padding:5px 12px;font-size:12px;font-weight:800;box-shadow:0 4px 10px rgba(245,165,36,.35);
}
.cap-badge.sm{padding:2px 8px;font-size:11px;margin-left:8px;vertical-align:middle;box-shadow:none}
.you-tag{margin-left:8px;font-size:11px;font-weight:700;color:var(--pri);background:var(--pri-l);padding:2px 8px;border-radius:999px}
.greet .cap-badge{margin:0 0 8px}

.team-head{display:flex;justify-content:space-between;align-items:center;gap:12px}
.team-head h2{margin:0}
.sacks{display:flex;justify-content:center;align-items:flex-end;gap:28px;padding:10px 0 4px;flex-wrap:wrap}
.sacks figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}
.sacks figcaption{display:flex;flex-direction:column;line-height:1.3}
.tgoal-wrap{text-align:center}
.tgoal{font-weight:800;font-size:20px;font-variant-numeric:tabular-nums}
.tgoal .muted{font-weight:500}
.home-team .tgoal-wrap{text-align:left}
.home-team .tgoal{font-size:17px}
.status{margin:4px 0;padding:10px 14px;border-radius:16px;background:var(--soft);font-weight:600;font-size:14px}
.status.good{background:rgba(47,178,106,.14);color:var(--green)}
.status.bad{background:var(--danger-bg);color:var(--red)}
.roster-title{margin:10px 0 2px;font-size:15px}
.roster{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.mrow{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:18px;background:var(--soft);flex-wrap:wrap}
.mrow.me{box-shadow:inset 0 0 0 2px var(--pri)}
.minfo{flex:1 1 180px;min-width:0;display:flex;flex-direction:column;gap:6px}
.minfo b{font-size:14px;overflow-wrap:anywhere}
.mcount{font-weight:800;font-variant-numeric:tabular-nums}
.mact{display:flex;gap:6px;flex:1 1 100%;justify-content:flex-end}
.dots{display:inline-flex;gap:5px}
.dots i{
  display:grid;place-items:center;width:24px;height:24px;border-radius:50%;
  font-style:normal;font-size:11px;font-weight:800;border:2px solid var(--line);color:var(--muted);
}
.dots .dot-hit{background:var(--green);border-color:var(--green);color:#fff}
.dots .dot-today{border-color:var(--amber);color:var(--amber)}
.dots .dot-future{opacity:.5}

.home-team .ht-row{display:flex;gap:14px;align-items:center}
.home-team h2{margin:0;font-size:18px}
.ht-copy{min-width:0;display:flex;flex-direction:column;gap:6px}
.ht-meta{display:flex;flex-direction:column;gap:6px;align-items:flex-start}
.home-team .status{margin:0}
.home-team .mini{align-self:flex-start}

.cap-bonus{display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:20px;background:linear-gradient(135deg,rgba(255,214,107,.22),rgba(245,165,36,.12));border:1px solid rgba(245,165,36,.4)}
.cb-head{display:flex;align-items:center;gap:12px}
.cb-head>span{font-size:26px}
.cb-head>div{flex:1;display:flex;flex-direction:column;min-width:0}
.cb-total{font-size:24px;font-weight:800;font-variant-numeric:tabular-nums}
.cb-days{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.cb-days li{display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:6px 10px;border-radius:12px;background:var(--soft)}
.cb-days li.future{opacity:.5}
.cb-days b{font-variant-numeric:tabular-nums}
.cb-det summary{cursor:pointer;font-weight:700;font-size:14px;padding:6px 0}
.cap-line{margin:0;font-size:14px}
.cap-admin{display:flex;flex-direction:column;gap:10px;padding:8px 0 12px}
.cap-toggle{flex-direction:row;align-items:center;gap:10px;font-weight:600;font-size:14px}
.cap-toggle input{width:auto}
.rules{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:14px}
.rules div{display:flex;flex-direction:column;gap:2px;padding:14px;border-radius:20px;background:var(--glass);border:1px solid var(--edge)}
.rules b{font-size:22px;color:var(--pri)}
.rules span{font-size:13px;color:var(--muted)}

.pick-list{list-style:none;margin:0;padding:0;max-height:260px;overflow:auto;display:flex;flex-direction:column;gap:4px}
.pick{flex-direction:row;align-items:center;gap:10px;font-weight:500;padding:8px 10px;border-radius:14px;background:var(--soft)}
.pick input{width:auto}
.pick small{margin-left:auto}

.card.sack-hero{
  position:relative;overflow:hidden;display:flex;align-items:center;justify-content:center;gap:20px;flex-wrap:wrap;
  background:linear-gradient(135deg,#FFF6D6,#FFE29A);border:1px solid rgba(245,165,36,.45);color:#5A3B10;
}
.card.sack-hero.done{background:linear-gradient(135deg,#E8FFE9,#B8F0C2);border-color:rgba(47,178,106,.5)}
:root[data-theme='dark'] .card.sack-hero{background:linear-gradient(135deg,rgba(255,217,120,.18),rgba(245,165,36,.08));color:inherit}
:root[data-theme='dark'] .card.sack-hero.done{background:linear-gradient(135deg,rgba(47,178,106,.22),rgba(47,178,106,.08))}
.sack-wrap{animation:bob 3s ease-in-out infinite;filter:drop-shadow(0 8px 10px rgba(138,90,36,.25));z-index:1}
@keyframes bob{50%{transform:translateY(-6px) rotate(-1.5deg)}}
.sh-copy{flex:1 1 200px;min-width:0;display:flex;flex-direction:column;gap:8px;z-index:1}
.sh-team{font-size:12px;font-weight:700;opacity:.75}
.bubble{
  position:relative;align-self:flex-start;background:#fff;color:#5A3B10;font-weight:800;font-size:15px;
  padding:10px 14px;border-radius:18px;box-shadow:0 4px 12px rgba(138,90,36,.18);
}
.bubble::before{
  content:'';position:absolute;left:-7px;top:50%;width:14px;height:14px;background:#fff;
  transform:translateY(-50%) rotate(45deg);border-radius:3px;
}
.sh-bar{height:14px;border-radius:999px;background:rgba(90,59,16,.16);overflow:hidden}
.sh-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,#FFC83D,#F5A524);transition:width .9s cubic-bezier(.3,1.25,.5,1)}
.sh-nums{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap;font-variant-numeric:tabular-nums}
.sh-nums b{font-size:20px}
.sh-nums span{font-size:13px;opacity:.75}
.sh-rice{font-size:13px;font-weight:700}
.sack-hero .mini{align-self:flex-start}
.hero-deco{position:absolute;opacity:.35;font-size:22px;pointer-events:none;animation:twinkle 3s ease-in-out infinite}
.hero-deco.d1{top:10px;left:14px}.hero-deco.d2{bottom:10px;right:18px;animation-delay:.8s}.hero-deco.d3{top:12px;right:22px;animation-delay:1.5s}
@media (prefers-reduced-motion:reduce){.sack.full,.spark,.sack-wrap,.hero-deco{animation:none}.sack g{transition:none !important}}
`