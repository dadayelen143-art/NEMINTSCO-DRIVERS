// src/App.jsx
import { useEffect, useState, useCallback, createContext, useContext } from 'react'
import Papa from 'papaparse'
import { supabase } from './supabase'
import { TRANSLATIONS } from './i18n'
import { THEME_CSS } from './theme'
import { XMAS_CSS, XmasScene, isXmas, XMAS_GREET } from './Christmas' // Christmas.jsx (capital C)
import Support from './Support' // must match the file name Support.jsx exactly (capital S): Vercel is case-sensitive
import CaptainReport from './CaptainReport'
import { useMyTeam, TeamSackHero, TeamTab, CaptainBadge, AdminTeams, TEAM_CSS } from './Teams' // Teams.jsx (capital T)
import { DelayNotice, KmRange, EXTRAS_CSS } from './DriverExtras' // DriverExtras.jsx (capital D, capital E)
import AdminRange, { RANGE_CSS } from './AdminRange' // AdminRange.jsx (capital A, capital R)

const TIERS = [[1700, 0], [1800, 100], [1900, 200], [2000, 300], [2100, 400], [2200, 500]]
const PCT_TIERS = [[2200, 3], [3000, 5], [4000, 10]] // [min earnings, bonus %]
const pctRate = (e) => PCT_TIERS.reduce((r, [min, p]) => (e >= min ? p : r), 0)
const peso = (n) => '₱' + Number(n || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const todayPH = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Manila' })
const CALL_TEL = '+639176805377'

function workDate(s) {
  if (!s) return null
  s = String(s).trim()
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (m) return `${m[3]}-${m[1].padStart(2, '0')}-${m[2].padStart(2, '0')}`
  return null
}
const num = (v) => parseFloat(String(v ?? '').replace(/[^0-9.-]/g, '')) || 0
const pick = (row, start) => {
  const k = Object.keys(row).find((k) => k.toLowerCase().replace(/[^a-z]/g, '').startsWith(start))
  return k ? row[k] : undefined
}

/* ---------- i18n Context ---------- */
const LangContext = createContext()
const useLang = () => useContext(LangContext)

/* ---------- small local copy (greeting + nav) ---------- */
const COPY = {
  en: {
    greet: ['Good morning', 'Good afternoon', 'Good evening'],
    hello: 'Hello',
    sub: 'Make today productive and hit your quota.',
    nav: { home: 'Home', tiers: 'Tiers', km: 'Km', help: 'Help', profile: 'Profile' },
    call: 'Call customer service',
    pctBonus: (p) => `${p}% bonus of your earnings`,
    youGet: 'You get',
    signOut: 'Sign out',
  },
  tl: {
    greet: ['Magandang umaga', 'Magandang hapon', 'Magandang gabi'],
    hello: 'Kumusta',
    sub: 'Gawing produktibo ang araw mo at abutin ang quota.',
    nav: { home: 'Home', tiers: 'Tiers', km: 'Km', help: 'Tulong', profile: 'Profile' },
    call: 'Tawagan ang customer service',
    pctBonus: (p) => `${p}% bonus ng kita mo`,
    youGet: 'Makukuha mo',
    signOut: 'Mag-sign out',
  },
  ceb: {
    greet: ['Maayong buntag', 'Maayong hapon', 'Maayong gabii'],
    hello: 'Kumusta',
    sub: 'Himoa nga produktibo ang adlaw ug maabot ang quota.',
    nav: { home: 'Home', tiers: 'Tiers', km: 'Km', help: 'Tabang', profile: 'Profile' },
    call: 'Tawag sa customer service',
    pctBonus: (p) => `${p}% nga bonus sa imong kita`,
    youGet: 'Makuha nimo',
    signOut: 'Mag-sign out',
  },
}
const phHour = () =>
  Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Manila', hour: 'numeric', hourCycle: 'h23' }).format(new Date()))
const greetIdx = () => { const h = phHour(); return h < 12 ? 0 : h < 18 ? 1 : 2 }

/* ---------- icons (inline SVG, no extra dependency) ---------- */
const PATHS = {
  home: <><path d="M3 11.5L12 4l9 7.5" /><path d="M5 10v10h5v-6h4v6h5V10" /></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3 6h.01M3 12h.01M3 18h.01" /></>,
  help: <><path d="M4 14v-2a8 8 0 0116 0v2" /><rect x="2" y="14" width="5" height="7" rx="2" /><rect x="17" y="14" width="5" height="7" rx="2" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0116 0" /></>,
  phone: <path d="M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.3a2 2 0 012.1-.4c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z" />,
  plus: <path d="M12 5v14M5 12h14" />,
  users: <><circle cx="9" cy="8" r="4" /><path d="M2 21a7 7 0 0114 0" /><path d="M16 4a4 4 0 010 8M22 21a7 7 0 00-4-6.3" /></>,
  upload: <><path d="M12 16V4M6 10l6-6 6 6" /><path d="M4 20h16" /></>,
  flame: <path d="M12 22c4 0 7-2.8 7-7 0-3-2-5-3.5-7C14.5 10 14 11 13 11c0-3-1-6-4-9-.5 3-4 5.5-4 12 0 4.5 3 8 7 8z" />,
  pin: <><path d="M12 22s7-6.2 7-12a7 7 0 10-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></>,
  package: <><path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" /><path d="M3 8l9 5 9-5M12 13v8" /></>,
  wallet: <><path d="M3 7a2 2 0 012-2h13v4" /><path d="M3 7v11a2 2 0 002 2h15V9H5a2 2 0 01-2-2z" /><circle cx="16" cy="14.5" r="1" /></>,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" />,
  car: <><path d="M3 13l2-6a2 2 0 011.9-1.4h10.2A2 2 0 0119 7l2 6v4H3v-4z" /><circle cx="7.5" cy="17" r="1.5" /><circle cx="16.5" cy="17" r="1.5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
  moon: <path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z" />,
  chevron: <path d="M9 6l6 6-6 6" />,
  logout: <><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4" /><path d="M16 17l5-5-5-5M21 12H9" /></>,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1" /></>,
  trophy: <><path d="M8 21h8M12 17v4" /><path d="M7 4h10v5a5 5 0 01-10 0V4z" /><path d="M17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3" /></>,
}
function Icon({ name, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name]}</svg>
  )
}

/* ---------- theme ---------- */
function useTheme() {
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light')
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('theme', theme)
  }, [theme])
  return [theme, setTheme]
}

function ThemeToggle({ theme, setTheme }) {
  return (
    <button
      className="icon ghost"
      title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
    >
      <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={18} />
    </button>
  )
}

function LangToggle({ lang, setLang }) {
  return (
    <select className="lang-select" aria-label="Language" value={lang} onChange={(e) => setLang(e.target.value)}>
      <option value="en">EN</option>
      <option value="tl">TL</option>
      <option value="ceb">CEB</option>
    </select>
  )
}

/* ---------- 24-hour countdown ---------- */
function useCountdown() {
  const calc = () => {
    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }))
    const end = new Date(now)
    end.setHours(24, 0, 0, 0)
    return Math.max(0, Math.floor((end - now) / 1000))
  }
  const [s, setS] = useState(calc)
  useEffect(() => {
    const t = setInterval(() => setS(calc()), 1000)
    return () => clearInterval(t)
  }, [])
  return s
}
const hms = (s) =>
  [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map((n) => String(n).padStart(2, '0')).join(':')

/* ---------- admin: 2-hour upload indicator ---------- */
const CYCLE = 2 * 60 * 60

function UploadStatus({ refreshKey }) {
  const [last, setLast] = useState(undefined)
  const [now, setNow] = useState(Date.now())

  useEffect(() => {
    const load = () =>
      supabase.from('upload_log').select('uploaded_at')
        .order('uploaded_at', { ascending: false }).limit(1).maybeSingle()
        .then(({ data }) => setLast(data ? new Date(data.uploaded_at).getTime() : null))
    load()
    const t = setInterval(load, 60000)
    return () => clearInterval(t)
  }, [refreshKey])

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  if (last === undefined) return null
  if (last === null) return (
    <section className="card sync late">
      <div className="sync-row">
        <span className="dot" />
        <div className="sync-text">
          <strong>No upload recorded yet</strong>
          <span className="muted small">Upload a CSV to start the 2-hour cycle.</span>
        </div>
      </div>
    </section>
  )

  const elapsed = Math.max(0, Math.floor((now - last) / 1000))
  const left = CYCLE - elapsed
  const overdue = left < 0
  const state = overdue ? 'late' : left <= 15 * 60 ? 'soon' : 'ok'
  const pct = Math.min(100, (elapsed / CYCLE) * 100)
  const ago = elapsed < 3600 ? `${Math.floor(elapsed / 60)} min ago` : `${Math.floor(elapsed / 3600)}h ${String(Math.floor((elapsed % 3600) / 60)).padStart(2, '0')}m ago`
  const at = new Date(last).toLocaleTimeString('en-PH', { timeZone: 'Asia/Manila', hour: 'numeric', minute: '2-digit' })

  return (
    <section className={`card sync ${state}`}>
      <div className="sync-row">
        <span className="dot" />
        <div className="sync-text">
          <strong>{overdue ? 'Upload overdue' : state === 'soon' ? 'Upload due soon' : 'Data is up to date'}</strong>
          <span className="muted small">Last upload {at} ({ago})</span>
        </div>
        <span className="sync-timer">{overdue ? `+${hms(-left)} late` : `Next in ${hms(left)}`}</span>
      </div>
      <div className="sync-bar"><i style={{ width: pct + '%' }} /></div>
    </section>
  )
}

/* ---------- small shared pieces ---------- */
function Logo() { return <span className="logo" aria-hidden="true">🚕</span> }

function Avatar({ name, size = 'lg' }) {
  const initial = (name || '?').trim().charAt(0).toUpperCase() || '?'
  return <span className={`avatar ${size}`} aria-hidden="true">{initial}</span>
}

function Greeting({ lang, name, sub, badge }) {
  const c = COPY[lang] || COPY.en
  return (
    <section className="greet">
      <div className="greet-copy">
        <span className="greet-kicker">{c.greet[greetIdx()]}{isXmas() ? ` · ${XMAS_GREET[lang] || XMAS_GREET.en}` : ''}</span>
        <h1>{c.hello}, {name} <span aria-hidden="true">{isXmas() ? '🎄' : '👋'}</span></h1>
        {badge}
        <p>{sub}</p>
      </div>
      <Avatar name={name} size="lg" />
    </section>
  )
}

function Stat({ icon, tone, label, value, sub }) {
  return (
    <div className="card stat">
      <span className={`ico ${tone || ''}`} aria-hidden="true"><Icon name={icon} size={20} /></span>
      <strong>{value}</strong>
      <span className="muted">{label}</span>
      {sub && <small className="muted">{sub}</small>}
    </div>
  )
}

/* sticky top nav: items split around an optional centre action (fab) */
function BottomNav({ items, active, onSelect, fab }) {
  const mid = Math.ceil(items.length / 2)
  const render = (it) => (
    <button
      key={it.id}
      type="button"
      className={'nav-item' + (active === it.id ? ' on' : '')}
      aria-current={active === it.id ? 'page' : undefined}
      onClick={() => onSelect(it.id)}
    >
      <Icon name={it.icon} size={22} />
      <span className="nav-label">{it.label}</span>
    </button>
  )
  return (
    <nav className="top-nav">
      {items.slice(0, mid).map(render)}
      {fab}
      {items.slice(mid).map(render)}
    </nav>
  )
}

/* ---------- app shell ---------- */
function AppInner() {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [theme, setTheme] = useTheme()
  const [lang, setLang] = useState('en')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return setProfile(null)
    supabase.from('profiles').select('*').eq('id', session.user.id).maybeSingle()
      .then(({ data }) => setProfile(data || { missing: true }))
  }, [session])

  if (session === undefined) return <p className="center">Loading…</p>
  if (!session) return <Login theme={theme} setTheme={setTheme} lang={lang} setLang={setLang} />
  if (!profile) return <p className="center">Loading…</p>

  const isAdmin = profile.role === 'admin'

  return (
    <LangContext.Provider value={TRANSLATIONS[lang]}>
      <main className={isAdmin ? 'wrap wide' : 'wrap'}>
        <header className="top">
          <div className="who">
            <Logo />
            <span className="who-name">NEMINTSCO-GSM</span>
          </div>
          <div className="top-right">
            <LangToggle lang={lang} setLang={setLang} />
            <ThemeToggle theme={theme} setTheme={setTheme} />
            {isAdmin && (
              <button className="icon ghost" title="Sign out" aria-label="Sign out" onClick={() => supabase.auth.signOut()}>
                <Icon name="logout" size={18} />
              </button>
            )}
          </div>
        </header>
        {isXmas() && <XmasScene />}
        {profile.missing
          ? <p className="card">Your account isn't set up yet. Please contact your dispatcher.</p>
          : isAdmin ? <Admin lang={lang} /> : <Driver profile={profile} lang={lang} />}
      </main>
    </LangContext.Provider>
  )
}

function Login({ theme, setTheme, lang, setLang }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setErr(error.message)
    setBusy(false)
  }

  return (
    <main className="wrap login">
      <div className="login-tools">
        <LangToggle lang={lang} setLang={setLang} />
        <ThemeToggle theme={theme} setTheme={setTheme} />
      </div>
      <section className="login-copy">
        {isXmas() && <XmasScene />}
        <span className="logo big-logo" aria-hidden="true">🚕</span>
        <h1 className="brand">Earn <span className="accent">Smarter.</span><br />Hit your <span className="accent">quota.</span></h1>
        <p className="muted lead">Sign in to see today's earnings, kilometers and how close you are to the next tier. Powered by NEMINTSCO-GSM</p>
      </section>
      <form className="card login-card" onSubmit={submit}>
        <label>Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
        <label>Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        {err && <p className="err">{err}</p>}
        <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </main>
  )
}

/* ---------- driver ---------- */
function Driver({ profile, lang }) {
  const t = useLang()
  const c = COPY[lang] || COPY.en
  const [tab, setTab] = useState('home')
  const [date, setDate] = useState(todayPH())
  const [rows, setRows] = useState([])
  const [history, setHistory] = useState([])
  const [updated, setUpdated] = useState(null)
  const left = useCountdown()
  const isToday = date === todayPH()

  // team incentive
  const team = useMyTeam()
  const me = team?.members.find((m) => m.sap === profile.sap_profile_id)
  const isCaptain = !!me?.isCaptain

  const load = useCallback(async () => {
    const { data: todayData } = await supabase.from('orders').select('pay,distance')
      .eq('work_date', date).eq('sap_profile_id', profile.sap_profile_id)
    setRows(todayData || [])

    // Fetch history for the last 30 days
    const past30 = new Date(); past30.setDate(past30.getDate() - 30)
    const past30Str = past30.toLocaleDateString('en-CA')
    const { data: histData } = await supabase.from('orders').select('work_date,pay')
      .eq('sap_profile_id', profile.sap_profile_id).gte('work_date', past30Str)
    setHistory(histData || [])

    setUpdated(new Date())
  }, [date, profile.sap_profile_id])

  useEffect(() => {
    load()

    const channel = supabase.channel('driver-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders', filter: `sap_profile_id=eq.${profile.sap_profile_id}` }, () => {
        load()
      }).subscribe()

    return () => supabase.removeChannel(channel)
  }, [load, profile.sap_profile_id])

  const earn = rows.reduce((s, r) => s + Number(r.pay), 0)
  const km = rows.reduce((s, r) => s + Number(r.distance), 0)
  const idx = TIERS.reduce((a, [min], i) => (earn >= min ? i : a), -1)
  const next = TIERS[idx + 1]
  const basic = idx >= 0 ? TIERS[idx][1] : 0
  const pct = Math.min(100, (earn / 2200) * 100)

  // Streak
  const dailyMap = {}
  history.forEach((h) => { dailyMap[h.work_date] = (dailyMap[h.work_date] || 0) + Number(h.pay) })

  let streak = 0
  const todayObj = new Date()

  for (let i = 0; i < 30; i++) {
    const d = new Date(); d.setDate(todayObj.getDate() - i)
    const dStr = d.toLocaleDateString('en-CA')
    if (dailyMap[dStr] >= 1700) streak++
    else if (i > 0) break
  }

  const name = profile.full_name || 'Driver'

  const tiersCard = (cls = '') => (
    <section className={`card tiers-card ${cls}`}>
      <h2>{t.tiers}</h2>
      <ul className="tiers">
        {[...PCT_TIERS].reverse().map(([min, p]) => {
          const on = earn >= min
          const active = pctRate(earn) === p
          const f = (n) => peso(n).replace('.00', '')
          const nxt = PCT_TIERS.find(([m]) => m > min) // next bonus tier, if any
          const label = nxt ? `${f(min)} – ${f(nxt[0] - 1)}` : `${f(min)} and above`
          return (
            <li key={'p' + min} className={on ? 'on' : ''}>
              <span className="check" aria-hidden="true">{on ? '✓' : ''}</span>
              <div>
                <b>{label}</b>
                <small>{c.pctBonus(p)}{active ? ` · ${c.youGet} ${peso(earn * p / 100)}` : ''}</small>
              </div>
            </li>
          )
        })}
        {[...TIERS].reverse().map(([min, b]) => {
          const on = earn >= min
          return (
            <li key={min} className={on ? 'on' : ''}>
              <span className="check" aria-hidden="true">{on ? '✓' : ''}</span>
              <div>
                <b>{min === 2200 ? `${peso(min).replace('.00', '')} – ${peso(PCT_TIERS[1][0] - 1).replace('.00', '')}` : peso(min).replace('.00', '')}</b>
                <small>{b === 0 ? '₱0' : `${peso(b).replace('.00', '')} basic`}</small>
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )

  return (
    <>
      <BottomNav
        active={tab}
        onSelect={setTab}
        items={[
          { id: 'home', icon: 'home', label: c.nav.home },
          { id: 'tiers', icon: 'list', label: c.nav.tiers },
          { id: 'km', icon: 'pin', label: c.nav.km },
          ...(team ? [{ id: 'team', icon: 'trophy', label: 'Team' }] : []),
          { id: 'help', icon: 'help', label: c.nav.help },
          { id: 'profile', icon: 'user', label: c.nav.profile },
        ]}
        fab={<a className="fab" href={`tel:${CALL_TEL}`} aria-label={c.call} title={c.call}><Icon name="phone" size={26} /></a>}
      />
      <Greeting lang={lang} name={name} sub={c.sub} badge={isCaptain && <CaptainBadge lang={lang} />} />

      {tab === 'home' && (
        <>
          <DelayNotice lang={lang} />

          {team && (
            <TeamSackHero team={team} mySap={profile.sap_profile_id} lang={lang} onOpen={() => setTab('team')} />
          )}

          <label className="date">Date<input type="date" value={date} max={todayPH()} onChange={(e) => setDate(e.target.value)} /></label>

          <section className="stats">
            <Stat icon="package" tone="violet" label={t.trips} value={rows.length} />
            <Stat icon="pin" tone="blue" label={t.distance} value={`${km.toFixed(1)} km`} />
            <Stat icon="flame" tone="orange" label={t.streak} value={streak} sub={t.daysHit} />
          </section>

          <div className="driver-grid">
            <section className="card hero">
              <svg className="hero-art" viewBox="0 0 200 120" aria-hidden="true">
                <path d="M0 120L70 28l32 42 24-30 74 80z" fill="rgba(255,255,255,.16)" />
                <path d="M70 120l52-58 30 34 48 24z" fill="rgba(255,255,255,.12)" />
              </svg>
              <div className="hero-top">
                <span className="chip"><Icon name="target" size={14} /> {t.dailyQuest}</span>
                <span className="timer">⏱ {isToday ? hms(left) : t.dayClosed}</span>
              </div>
              <span className="hero-sub">{t.earnings}</span>
              <strong className="big">{peso(earn)}</strong>
              <button type="button" className="hero-go" aria-label={t.tiers} onClick={() => setTab('tiers')}>
                <Icon name="chevron" size={22} />
              </button>
              <div className="bar-row">
                <div className="bar" role="progressbar" aria-valuemin="0" aria-valuemax="2200" aria-valuenow={Math.min(earn, 2200)}>
                  <i style={{ width: pct + '%' }} />
                </div>
                <span>{Math.round(pct)}%</span>
              </div>
              <p className="goal">
                {next ? <>Earn <b>{peso(next[0] - earn)}</b> {t.earnMore} {peso(next[1])} {t.basicRate}</>
                  : <>{t.topTier}</>}
              </p>
              <p className="reward">
                <span className="coin" aria-hidden="true">₱</span>
                {basic > 0 ? `${t.basicRateNow} ${peso(basic)}` : t.unlockFirst}
              </p>
            </section>
            {tiersCard('desktop-only')}
          </div>

          <KmRange sap={profile.sap_profile_id} lang={lang} refreshKey={updated?.getTime()} />

          <p className="muted small center">{t.lastUpdated} {updated?.toLocaleTimeString()}. {t.recordsUploaded}</p>
        </>
      )}

      {tab === 'tiers' && tiersCard()}

      {tab === 'km' && <KmRange sap={profile.sap_profile_id} lang={lang} refreshKey={updated?.getTime()} />}

      {tab === 'team' && team && <TeamTab team={team} mySap={profile.sap_profile_id} lang={lang} />}

      {tab === 'help' && <Support lang={lang} />}

      {tab === 'profile' && (
        <section className="card profile-card">
          <Avatar name={name} size="xl" />
          <h2>{name}</h2>
          {isCaptain && <CaptainBadge lang={lang} />}
          {team && <span className="muted">{team.name}</span>}
          {profile.sap_profile_id && <span className="muted">ID {profile.sap_profile_id}</span>}
          <button type="button" className="ghost" onClick={() => supabase.auth.signOut()}>
            <Icon name="logout" size={16} /> {c.signOut}
          </button>
        </section>
      )}

    </>
  )
}

/* ---------- admin ---------- */
function Admin({ lang }) {
  const [tab, setTab] = useState('drivers')
  const [synced, setSynced] = useState(0)
  return (
    <>
      <BottomNav
        active={tab}
        onSelect={setTab}
        items={[
          { id: 'drivers', icon: 'users', label: 'Drivers' },
          { id: 'report', icon: 'list', label: 'Report' },
          { id: 'upload', icon: 'upload', label: 'Upload' },
          { id: 'teams', icon: 'trophy', label: 'Teams' },
        ]}
        fab={
          <button type="button" className={'fab' + (tab === 'create' ? ' on' : '')} aria-label="New driver" title="New driver" onClick={() => setTab('create')}>
            <Icon name="plus" size={26} />
          </button>
        }
      />
      <Greeting lang={lang} name="Admin" sub="Upload data and manage your drivers." />
      <UploadStatus refreshKey={synced} />
      {tab === 'drivers' && <Drivers />}
      {tab === 'report' && <AdminRange />}
      {tab === 'upload' && <Upload onUploaded={() => setSynced((n) => n + 1)} />}
      {tab === 'teams' && <AdminTeams />}
      {tab === 'create' && (
        <section className="card">
          <h2>New driver</h2>
          <CreateDriver />
        </section>
      )}
    </>
  )
}

function Drivers() {
  const [date, setDate] = useState(todayPH())
  const [orders, setOrders] = useState([])
  const [people, setPeople] = useState([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [confirm, setConfirm] = useState(null) // 'day' | 'before' | 'range'
  const [beforeCount, setBeforeCount] = useState(0)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState('')
  const [addDriverSap, setAddDriverSap] = useState(null)

  // delete by date range
  const [delFrom, setDelFrom] = useState(todayPH())
  const [delTo, setDelTo] = useState(todayPH())
  const [rangeCount, setRangeCount] = useState(0)
  const loD = delFrom <= delTo ? delFrom : delTo // dates can be picked in any order
  const hiD = delFrom <= delTo ? delTo : delFrom

  // delete driver
  const [removeFor, setRemoveFor] = useState(null) // { sap, name }
  const [removeData, setRemoveData] = useState(false)
  const [removing, setRemoving] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    let all = [], from = 0
    for (;;) {
      const { data } = await supabase.from('orders').select('sap_profile_id,pay,distance')
        .eq('work_date', date).order('order_id').range(from, from + 999)
      all = all.concat(data || [])
      if (!data || data.length < 1000) break
      from += 1000
    }
    const { data: p } = await supabase.from('profiles').select('full_name,sap_profile_id').eq('role', 'driver')
    setOrders(all); setPeople(p || []); setLoading(false)
  }, [date])

  useEffect(() => { load() }, [load])

  const map = new Map(people.map((p) => [p.sap_profile_id, { sap: p.sap_profile_id, name: p.full_name || '—', earn: 0, km: 0, trips: 0 }]))
  orders.forEach((o) => {
    const d = map.get(o.sap_profile_id) || { sap: o.sap_profile_id, name: 'Not registered', earn: 0, km: 0, trips: 0 }
    d.earn += Number(o.pay); d.km += Number(o.distance); d.trips++
    map.set(o.sap_profile_id, d)
  })
  const all = [...map.values()].sort((a, b) => b.earn - a.earn)
  const list = all.filter((d) => (d.name + d.sap).toLowerCase().includes(q.toLowerCase()))
  const basicOf = (e) => TIERS.reduce((b, [min, r]) => (e >= min ? r : b), 0)
  const total = all.reduce((s, d) => s + d.earn, 0)
  const km = all.reduce((s, d) => s + d.km, 0)
  const qualified = all.filter((d) => d.earn >= 1700).length

  const exportCsv = () => {
    const csv = Papa.unparse(list.map((d) => ({ Date: date, 'Sap Profile Id': d.sap, Name: d.name, Trips: d.trips, Km: d.km.toFixed(2), Earnings: d.earn.toFixed(2), 'Basic rate': basicOf(d.earn) })))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `drivers_${date}.csv`; a.click()
  }

  const askBefore = async () => {
    const { count } = await supabase.from('orders').select('order_id', { count: 'exact', head: true }).lt('work_date', date)
    setBeforeCount(count || 0); setConfirm('before')
  }

  const askRange = async () => {
    setNotice('')
    const { count, error } = await supabase.from('orders').select('order_id', { count: 'exact', head: true })
      .gte('work_date', loD).lte('work_date', hiD)
    if (error) return setNotice('Could not count orders: ' + error.message)
    setRangeCount(count || 0); setConfirm('range')
  }

  const doDelete = async () => {
    setDeleting(true); setNotice('')
    let error = null, count = 0

    if (confirm === 'range') {
      // preferred: SQL function (admin_delete_orders_range), fast and not blocked by row policies
      const rpc = await supabase.rpc('admin_delete_orders_range', { p_from: loD, p_to: hiD })
      if (!rpc.error) {
        count = Number(rpc.data) || 0
      } else {
        // fallback: plain delete (needs a delete policy for admins)
        const res = await supabase.from('orders').delete({ count: 'exact' }).gte('work_date', loD).lte('work_date', hiD)
        error = res.error; count = res.count || 0
      }
    } else {
      let query = supabase.from('orders').delete({ count: 'exact' })
      query = confirm === 'day' ? query.eq('work_date', date) : query.lt('work_date', date)
      const res = await query
      error = res.error; count = res.count || 0
    }

    setDeleting(false); setConfirm(null)
    if (error) return setNotice('Delete failed: ' + error.message)
    if (!count) return setNotice('Nothing was deleted. Check your permissions or the dates.')
    setNotice(`Deleted ${count.toLocaleString()} orders.`)
    load()
  }

  const doRemove = async () => {
    setRemoving(true); setNotice('')
    const { error } = await supabase.rpc('admin_delete_driver', {
      p_sap_profile_id: removeFor.sap,
      p_delete_data: removeData,
    })
    setRemoving(false)
    if (error) { setRemoveFor(null); return setNotice('Could not delete driver: ' + error.message) }
    setNotice(`${removeFor.name} was removed.`)
    setRemoveFor(null); setRemoveData(false)
    load()
  }

  const confirmTitle =
    confirm === 'day' ? `Delete ${date}?`
      : confirm === 'before' ? `Delete before ${date}?`
        : `Delete ${loD} → ${hiD}?`

  return (
    <>
      <section className="stats four">
        <Stat icon="wallet" tone="violet" label="Total earnings" value={peso(total)} />
        <Stat icon="pin" tone="blue" label="Total distance" value={`${km.toFixed(1)} km`} />
        <Stat icon="car" tone="green" label="Drivers with trips" value={all.filter((d) => d.trips).length} />
        <Stat icon="star" tone="orange" label="Reached ₱1,700" value={qualified} />
      </section>

      <div className="row">
        <label className="date">Date<input type="date" value={date} max={todayPH()} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="date grow">Search<input placeholder="Name or ID" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <button className="ghost" onClick={load}>Refresh</button>
        <button className="ghost" onClick={exportCsv}>Export CSV</button>
      </div>

      {notice && <p className="card notice">{notice}</p>}

      <section className="card">
        {loading ? <p className="muted">Loading…</p> : (
          <table className="tbl">
            <thead><tr><th>Driver</th><th>ID</th><th>Trips</th><th>Km</th><th>Earnings</th><th>Basic rate</th></tr></thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.sap} className={d.earn >= 1700 ? 'on' : ''}>
                  <td data-label="Driver" className="name">
                    <span>{d.name}</span>
                    {d.name === 'Not registered' ? (
                      <button className="mini primary" onClick={() => setAddDriverSap(d.sap)}>+ Add</button>
                    ) : (
                      <button className="mini ghost-del" onClick={() => setRemoveFor({ sap: d.sap, name: d.name })}>Delete</button>
                    )}
                  </td>
                  <td data-label="ID">{d.sap}</td>
                  <td data-label="Trips">{d.trips}</td>
                  <td data-label="Km">{d.km.toFixed(1)}</td>
                  <td data-label="Earnings" className="earn">{peso(d.earn)}</td>
                  <td data-label="Basic rate">{peso(basicOf(d.earn))}</td>
                </tr>
              ))}
              {!list.length && <tr className="empty"><td colSpan="6" className="muted">No records for this date.</td></tr>}
            </tbody>
          </table>
        )}
      </section>

      {/* Clean up data section */}
      <section className="card danger">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <h2 style={{ fontSize: '18px', margin: 0 }}>Clean up data</h2>
            <p className="muted small" style={{ margin: '4px 0 0 0' }}>Delete old orders manually. Note: 60-day auto-cleanup is already active.</p>
          </div>
          <div className="row end" style={{ margin: 0 }}>
            <button className="del" disabled={!orders.length} onClick={() => setConfirm('day')}>
              Delete {date} ({orders.length.toLocaleString()} orders)
            </button>
            <button className="del ghost-del" onClick={askBefore}>Delete before {date}</button>
          </div>
        </div>

        {/* delete a custom date range */}
        <div className="row" style={{ marginTop: 14, alignItems: 'flex-end' }}>
          <label className="date">From<input type="date" value={delFrom} max={todayPH()} onChange={(e) => setDelFrom(e.target.value)} /></label>
          <label className="date">To<input type="date" value={delTo} max={todayPH()} onChange={(e) => setDelTo(e.target.value)} /></label>
          <button className="del" onClick={askRange}>Delete {loD === hiD ? loD : `${loD} → ${hiD}`}</button>
        </div>
      </section>

      {confirm && (
        <div className="overlay" role="dialog" aria-modal="true" onClick={() => !deleting && setConfirm(null)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()}>
            <h2>{confirmTitle}</h2>
            <p>
              {confirm === 'day'
                ? <>This permanently deletes <b>{orders.length.toLocaleString()} orders</b> for {date}.</>
                : confirm === 'before'
                  ? <>This permanently deletes <b>{beforeCount.toLocaleString()} orders</b> dated before {date}.</>
                  : <>This permanently deletes <b>{rangeCount.toLocaleString()} orders</b> from {loD} to {hiD} (both days included).</>}
            </p>
            <div className="row end">
              <button className="ghost" disabled={deleting} onClick={() => setConfirm(null)}>Cancel</button>
              <button className="del" disabled={deleting} onClick={doDelete}>{deleting ? 'Deleting…' : 'Yes, delete'}</button>
            </div>
          </div>
        </div>
      )}

      {addDriverSap && (
        <div className="overlay" role="dialog" aria-modal="true" onClick={() => setAddDriverSap(null)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()}>
            <h2>Add driver account</h2>
            <p className="muted">Sap Profile ID: <b>{addDriverSap}</b></p>
            <CreateDriver initialSap={addDriverSap} onDone={() => { setAddDriverSap(null); load() }} />
          </div>
        </div>
      )}

      {removeFor && (
        <div className="overlay" role="dialog" aria-modal="true" onClick={() => !removing && setRemoveFor(null)}>
          <div className="modal card" onClick={(e) => e.stopPropagation()}>
            <h2>Delete {removeFor.name}?</h2>
            <p>This removes their login and profile (ID {removeFor.sap}). They will no longer be able to sign in.</p>
            <label style={{ flexDirection: 'row', alignItems: 'center', gap: 10, fontWeight: 500 }}>
              <input type="checkbox" style={{ width: 'auto' }} checked={removeData} onChange={(e) => setRemoveData(e.target.checked)} />
              Also delete their order history
            </label>
            <div className="row end">
              <button className="ghost" disabled={removing} onClick={() => setRemoveFor(null)}>Cancel</button>
              <button className="del" disabled={removing} onClick={doRemove}>{removing ? 'Deleting…' : 'Yes, delete driver'}</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

function Upload({ onUploaded }) {
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  const onFile = (e) => {
    const file = e.target.files[0]; if (!file) return
    setBusy(true); setMsg('Reading file…')
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      complete: async ({ data }) => {
        const map = new Map(); let skipped = 0
        data.forEach((r) => {
          const order_id = String(pick(r, 'orderid') ?? '').trim()
          const sap = String(pick(r, 'sapprofileid') ?? '').trim()
          const created = pick(r, 'createtime'), done = pick(r, 'completedtime')
          const wd = workDate(created) || workDate(done)
          if (!order_id || !sap || !wd) return skipped++
          map.set(order_id, {
            order_id, sap_profile_id: sap, work_date: wd,
            created_time: created ?? null, completed_time: done ?? null,
            distance: num(pick(r, 'distance')), pay: num(pick(r, 'totalpay')),
          })
        })
        const rows = [...map.values()]
        for (let i = 0; i < rows.length; i += 500) {
          const { error } = await supabase.from('orders').upsert(rows.slice(i, i + 500), { onConflict: 'order_id' })
          if (error) { setBusy(false); return setMsg('Upload failed: ' + error.message) }
        }
        await supabase.from('upload_log').insert({ rows_count: rows.length })
        onUploaded?.()
        // show the date span that was saved so it is easy to confirm the right days went in
        const dates = rows.map((r) => r.work_date).sort()
        const span = dates.length ? ` Dates: ${dates[0]} to ${dates[dates.length - 1]}.` : ''
        setMsg(`Done. ${rows.length} orders saved${skipped ? `, ${skipped} rows skipped` : ''}.${span}`)
        setBusy(false); e.target.value = ''
      },
      error: (er) => { setBusy(false); setMsg('Could not read file: ' + er.message) },
    })
  }

  return (
    <section className="card">
      <h2>Upload CSV</h2>
      <p className="muted">Upload the latest export. Orders already saved are updated, not duplicated.</p>
      <input type="file" accept=".csv" onChange={onFile} disabled={busy} />
      {msg && <p>{msg}</p>}
    </section>
  )
}

function CreateDriver({ initialSap = '', onDone }) {
  const [form, setForm] = useState({ full_name: '', sap_profile_id: initialSap, email: '', password: '' })
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const [show, setShow] = useState(false)

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const genPassword = () => {
    const c = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
    let p = ''
    for (let i = 0; i < 10; i++) p += c[Math.floor(Math.random() * c.length)]
    setForm({ ...form, password: p }); setShow(true)
  }

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr(''); setMsg('')

    const { error } = await supabase.rpc('admin_create_driver', {
      p_email: form.email,
      p_password: form.password,
      p_full_name: form.full_name,
      p_sap_profile_id: form.sap_profile_id,
    })

    setBusy(false)
    if (error) return setErr(error.message)

    setMsg(`Driver created successfully!\nEmail: ${form.email}\nPassword: ${form.password}`)
    setForm({ full_name: '', sap_profile_id: '', email: '', password: '' })
    onDone?.()
  }

  return (
    <div>
      <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label>Full name<input value={form.full_name} onChange={set('full_name')} required /></label>
        <label>Sap Profile ID<input value={form.sap_profile_id} onChange={set('sap_profile_id')} required /></label>
        <label>Email<input type="email" value={form.email} onChange={set('email')} required /></label>
        <label>
          Password
          <div className="pw-row">
            <input type={show ? 'text' : 'password'} value={form.password} onChange={set('password')} minLength={6} required />
            <button type="button" className="ghost icon" onClick={() => setShow((s) => !s)}>{show ? '🙈' : '👁️'}</button>
            <button type="button" className="ghost" onClick={genPassword}>Generate</button>
          </div>
        </label>
        {err && <p className="err">{err}</p>}
        {msg && <p className="creds">{msg}</p>}
        <div className="row end">
          {onDone && <button type="button" className="ghost" onClick={onDone}>Cancel</button>}
          <button className="primary" disabled={busy}>{busy ? 'Creating…' : 'Create driver'}</button>
        </div>
      </form>
    </div>
  )
}

export default function App() {
  return (
    <>
      <style>{THEME_CSS}</style>
      <style>{TEAM_CSS}</style>
      <style>{EXTRAS_CSS}</style>
      <style>{RANGE_CSS}</style>
      {isXmas() && <style>{XMAS_CSS}</style>}
      <AppInner />
    </>
  )
}