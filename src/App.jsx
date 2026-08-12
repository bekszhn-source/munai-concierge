import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import Header from './components/Header.jsx'
import ShiftStrip from './components/ShiftStrip.jsx'
import ConciergeTab from './components/ConciergeTab.jsx'
import JourneyTab from './components/JourneyTab.jsx'
import InsightsTab from './components/InsightsTab.jsx'
import InfoTab from './components/InfoTab.jsx'
import DocumentModal from './components/DocumentModal.jsx'
import RatingModal from './components/RatingModal.jsx'
import { OrnamentDivider } from './components/Ornament.jsx'

import { useT } from './i18n.js'
import { runLocalAgent } from './agent/localAgent.js'
import { askClaude, isLiveConfigured } from './agent/claude.js'
import { routeIntent } from './data/departments.js'
import { ENPS_BASE, USER, COMPANY } from './data/company.js'

/** Нумерация заявок начинается с 1847 — номер из демо-сценария PRD §11. */
let ticketSeq = 1846

const greeting = (lang) =>
  lang === 'kz'
    ? `Сәлеметсіз бе, ${USER.name.split(' ')[0]}! Мен — Мұнай Консьержбін. Анықтама, демалыс, рұқсат, ЕМС және вахтадағы тұрмыс бойынша сұраңыз — компания құжаттары бойынша жауап беріп, өтінімді бірден рәсімдеймін.`
    : `Здравствуйте, ${USER.name.split(' ')[0]}. Я Мұнай Консьерж — единое окно сотрудника Oil Infinity.\nСпрашивайте про справки, отпуск, оплату, доступы, ДМС и быт на вахте. Отвечаю по документам компании, оформляю заявку и выдаю готовый документ.`

export default function App() {
  const [lang, setLang] = useState('ru')
  const [tab, setTab] = useState(0)
  const [online, setOnline] = useState(navigator.onLine)

  const t = useT(lang)

  const [messages, setMessages] = useState([{ role: 'assistant', content: greeting('ru') }])
  const [busy, setBusy] = useState(false)
  const [tickets, setTickets] = useState([])
  const [ratings, setRatings] = useState([])
  const [docTicket, setDocTicket] = useState(null)
  const [rateTicket, setRateTicket] = useState(null)
  const [enpsPulse, setEnpsPulse] = useState(false)
  const [toast, setToast] = useState(null)

  const sessionRef = useRef({ pending: null })

  // приветствие переписывается при смене языка, если разговор ещё не начат
  useEffect(() => {
    setMessages((prev) =>
      prev.length === 1 && prev[0].role === 'assistant'
        ? [{ role: 'assistant', content: greeting(lang) }]
        : prev
    )
  }, [lang])

  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])

  // eNPS пересчитывается от отзывов сотрудников (PRD §5.4)
  const enps = useMemo(() => {
    let p = ENPS_BASE.promoters
    let d = ENPS_BASE.detractors
    let n = ENPS_BASE.promoters + ENPS_BASE.passives + ENPS_BASE.detractors
    for (const r of ratings) {
      n += 1
      if (r >= 5) p += 1
      else if (r <= 3) d += 1
    }
    return Math.round(((p - d) / n) * 100)
  }, [ratings])

  const ticketsByDept = useMemo(() => {
    const acc = {}
    for (const tk of tickets) acc[tk.department] = (acc[tk.department] || 0) + 1
    return acc
  }, [tickets])

  const showToast = (text) => {
    setToast(text)
    setTimeout(() => setToast(null), 3500)
  }

  /** Заявка живёт: принята → в работе → закрыта, после чего можно оценить. */
  const scheduleLifecycle = useCallback((id, escalated) => {
    setTimeout(() => {
      setTickets((prev) =>
        prev.map((x) => (x.id === id && x.status === 'new' ? { ...x, status: 'work' } : x))
      )
    }, 2500)
    setTimeout(
      () => {
        setTickets((prev) =>
          prev.map((x) => (x.id === id && x.status !== 'done' ? { ...x, status: 'done' } : x))
        )
      },
      escalated ? 9000 : 14000
    )
  }, [])

  const applyResponse = useCallback(
    (res) => {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          source: res.source,
          escalated: res.escalated || res.urgency === 'high',
        },
      ])

      if (res.ticket) {
        const route = routeIntent(res.intent)
        const id = ++ticketSeq
        const ticket = {
          id,
          title: res.ticket.title,
          department: res.ticket.department || route.department,
          sla_hours: res.ticket.sla_hours || route.sla_hours,
          escalated: res.urgency === 'high' || Boolean(route.escalate),
          document: res.document || null,
          status: 'new',
          rating: null,
          createdAt: Date.now(),
        }
        setTickets((prev) => [ticket, ...prev])
        scheduleLifecycle(id, ticket.escalated)
      }
    },
    [scheduleLifecycle]
  )

  const send = useCallback(
    async (text) => {
      setMessages((prev) => [...prev, { role: 'user', content: text }])
      setBusy(true)

      // Живая модель — только если настроена и есть сеть. Иначе локальный агент (PRD §14).
      let res = null
      if (online && isLiveConfigured() && !sessionRef.current.pending) {
        const history = [
          ...messages.map((m) => ({ role: m.role, content: m.content })),
          { role: 'user', content: text },
        ].filter((m) => m.role === 'user' || m.role === 'assistant')
        res = await askClaude(history)
      }

      if (!res) {
        const local = runLocalAgent(text, sessionRef.current, lang)
        sessionRef.current = local.session || { pending: null }
        res = local
      } else {
        sessionRef.current = { pending: null }
        await new Promise((r) => setTimeout(r, 120))
      }

      applyResponse(res)
      setBusy(false)
    },
    [messages, online, lang, applyResponse]
  )

  const submitRating = (ticket, score, comment) => {
    setTickets((prev) =>
      prev.map((x) => (x.id === ticket.id ? { ...x, rating: score, comment } : x))
    )
    setRatings((prev) => [...prev, score])
    setRateTicket(null)
    setEnpsPulse(true)
    setTimeout(() => setEnpsPulse(false), 2200)
    showToast(t.rateThanks)
  }

  const TABS = [
    { n: 0, name: t.tabInfo, sub: t.tabInfoSub },
    { n: 1, name: t.tab1, sub: t.tab1Sub },
    { n: 2, name: t.tab2, sub: t.tab2Sub },
    { n: 3, name: t.tab3, sub: t.tab3Sub },
  ]

  /** Из справочника можно сразу уйти в чат с готовым вопросом. */
  const askFromInfo = (text) => {
    setTab(1)
    send(text)
  }

  return (
    <div className="app">
      <Header t={t} lang={lang} setLang={setLang} online={online} />

      <main className="main">
        <section className="hero">
          <span className="hero-kicker mono">{t.heroKicker}</span>
          <h1 className="hero-title">{t.heroTitle}</h1>
          <p className="hero-lead">{t.heroLead}</p>
          <dl className="facts">
            {[
              [COMPANY.employees.toLocaleString('ru-RU'), t.factEmployees],
              [COMPANY.rotational.toLocaleString('ru-RU'), t.factRotational],
              [COMPANY.fields, t.factFields],
              [COMPANY.hrTeam, t.factHr],
            ].map(([v, l]) => (
              <div className="fact" key={l}>
                <dt className="fact-value">{v}</dt>
                <dd className="fact-label mono">{l}</dd>
              </div>
            ))}
          </dl>
        </section>

        <OrnamentDivider />

        <ShiftStrip t={t} />

        <OrnamentDivider />

        <nav className="tabs" role="tablist" aria-label="Разделы">
          {TABS.map((x) => (
            <button
              key={x.n}
              role="tab"
              aria-selected={tab === x.n}
              className={'tab' + (tab === x.n ? ' is-active' : '')}
              onClick={() => setTab(x.n)}
            >
              <span className="mono tab-num">0{x.n + 1}</span>
              <span className="tab-name">{x.name}</span>
              <span className="tab-sub mono">{x.sub}</span>
            </button>
          ))}
        </nav>

        <div className="tab-body" role="tabpanel">
          {tab === 0 && <InfoTab t={t} lang={lang} onAsk={askFromInfo} />}
          {tab === 1 && (
            <ConciergeTab
              t={t}
              lang={lang}
              messages={messages}
              onSend={send}
              busy={busy}
              tickets={tickets}
              onDownload={setDocTicket}
              onRate={setRateTicket}
            />
          )}
          {tab === 2 && (
            <JourneyTab
              t={t}
              lang={lang}
              enps={enps}
              enpsPulse={enpsPulse}
              ticketsByDept={ticketsByDept}
            />
          )}
          {tab === 3 && <InsightsTab t={t} lang={lang} />}
        </div>
      </main>

      <OrnamentDivider />

      <footer className="footer">
        <span className="mono">{t.disclaimer}</span>
        <span className="mono dim">Oil Infinity · Мұнай Консьерж · 2025</span>
      </footer>

      {docTicket && <DocumentModal t={t} ticket={docTicket} onClose={() => setDocTicket(null)} />}
      {rateTicket && (
        <RatingModal
          t={t}
          ticket={rateTicket}
          onSubmit={submitRating}
          onClose={() => setRateTicket(null)}
        />
      )}
      {toast && <div className="toast">{toast}</div>}
    </div>
  )
}
