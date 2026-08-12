/**
 * Вкладка 1 «Мой консьерж» (PRD §6) — что получает сотрудник.
 * Чат с агентом + голосовой ввод, 4 карточки быстрых действий,
 * панель «Мои заявки» с живым таймером SLA, кнопки «Скачать документ» и «Оценить».
 */

import { useEffect, useRef, useState } from 'react'
import useSpeech from '../hooks/useSpeech.js'
import { DEPARTMENTS } from '../data/departments.js'
import { DOC_TYPES } from '../data/documents.js'

const QUICK = [
  { key: 'qSpravka', sub: 'qSpravkaSub', icon: '▤', msg: 'Нужна справка о доходах для банка' },
  { key: 'qOtpusk', sub: 'qOtpuskSub', icon: '◷', msg: 'Хочу оформить заявление на отпуск' },
  { key: 'qDostup', sub: 'qDostupSub', icon: '⌘', msg: 'Нужен доступ к 1С и SAP' },
  { key: 'qSoc', sub: 'qSocSub', icon: '✧', msg: 'Нужна материальная помощь' },
]

function slaLabel(ticket, t, now) {
  if (ticket.status === 'done') return null
  const deadline = ticket.createdAt + ticket.sla_hours * 3600 * 1000
  const left = deadline - now
  if (left <= 0) return { text: t.slaOver, over: true }
  const h = Math.floor(left / 3600000)
  const m = Math.floor((left % 3600000) / 60000)
  const s = Math.floor((left % 60000) / 1000)
  return {
    text: `${t.slaLeft} ${h > 0 ? `${h} ч ` : ''}${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
    over: false,
  }
}

function Message({ m, t }) {
  if (m.role === 'user') {
    return (
      <div className="msg msg-user">
        <div className="bubble">{m.content}</div>
      </div>
    )
  }
  return (
    <div className="msg msg-agent">
      <div className="bubble">
        {m.content
          .split('\n')
          .filter((line) => line.trim())
          .map((line, i) => (
            <p key={i}>{line}</p>
          ))}
        {m.source && (
          <div className="src mono">
            <span className="src-tag">{t.source}</span> {m.source}
          </div>
        )}
        {m.escalated && <div className="esc-tag mono">ЭСКАЛАЦИЯ · ПРИОРИТЕТ HIGH</div>}
      </div>
    </div>
  )
}

export default function ConciergeTab({
  t,
  lang,
  messages,
  onSend,
  busy,
  tickets,
  onDownload,
  onRate,
}) {
  const [input, setInput] = useState('')
  const [now, setNow] = useState(Date.now())
  const scrollRef = useRef(null)
  const inputRef = useRef(null)

  const { supported, listening, toggle } = useSpeech(lang, (text, final) => {
    setInput(text)
    if (final) inputRef.current?.focus()
  })

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages, busy])

  const submit = (e) => {
    e?.preventDefault()
    const text = input.trim()
    if (!text || busy) return
    setInput('')
    onSend(text)
  }

  return (
    <div className="tab-grid">
      <section className="panel chat-panel">
        <div className="chat-scroll" ref={scrollRef}>
          {messages.map((m, i) => (
            <Message key={i} m={m} t={t} />
          ))}
          {busy && (
            <div className="msg msg-agent">
              <div className="bubble typing">
                <span className="mono">{t.thinking}</span>
                <i /><i /><i />
              </div>
            </div>
          )}
        </div>

        <div className="quick">
          <div className="quick-title mono label">{t.quickTitle}</div>
          <div className="quick-cards">
            {QUICK.map((q) => (
              <button
                key={q.key}
                type="button"
                className="quick-card"
                onClick={() => !busy && onSend(q.msg)}
                disabled={busy}
              >
                <span className="quick-icon" aria-hidden="true">{q.icon}</span>
                <span className="quick-name">{t[q.key]}</span>
                <span className="quick-sub mono">{t[q.sub]}</span>
              </button>
            ))}
          </div>
        </div>

        <form className="composer" onSubmit={submit}>
          <button
            type="button"
            className={'mic' + (listening ? ' is-live' : '')}
            onClick={toggle}
            disabled={!supported}
            aria-label={supported ? t.voice : t.voiceUnsupported}
            title={supported ? t.voice : t.voiceUnsupported}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Z"
                fill="currentColor"
              />
              <path
                d="M5 11a7 7 0 0 0 14 0M12 18v3"
                stroke="currentColor"
                strokeWidth="1.8"
                fill="none"
                strokeLinecap="round"
              />
            </svg>
          </button>
          <input
            ref={inputRef}
            className="composer-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? t.voiceListening : t.inputPlaceholder}
            aria-label={t.inputPlaceholder}
            disabled={busy}
          />
          <button type="submit" className="btn btn-accent send" disabled={busy || !input.trim()}>
            {t.send}
          </button>
        </form>
      </section>

      <section className="panel tickets-panel">
        <div className="panel-head">
          <h2 className="panel-title">{t.myTickets}</h2>
          <span className="mono count">{tickets.length}</span>
        </div>

        {tickets.length === 0 && <p className="empty">{t.noTickets}</p>}

        <ul className="tickets">
          {tickets.map((tk) => {
            const dep = DEPARTMENTS[tk.department] || {}
            const sla = slaLabel(tk, t, now)
            const statusKey =
              tk.status === 'done'
                ? 'statusDone'
                : tk.escalated
                ? 'statusEscalated'
                : 'statusWork'
            return (
              <li key={tk.id} className={'ticket status-' + tk.status + (tk.escalated ? ' is-esc' : '')}>
                <div className="ticket-top">
                  <span className="mono ticket-no">
                    {t.ticketNo}
                    {tk.id}
                  </span>
                  <span className={'badge badge-' + (tk.status === 'done' ? 'done' : tk.escalated ? 'esc' : 'work')}>
                    {t[statusKey]}
                  </span>
                </div>

                <div className="ticket-title">{tk.title}</div>

                <div className="ticket-meta">
                  <span className="dep" style={{ '--dep': dep.color || '#F2A33C' }}>
                    <i /> {tk.department}
                  </span>
                  {sla && (
                    <span className={'mono sla' + (sla.over ? ' is-over' : '')}>{sla.text}</span>
                  )}
                </div>

                <div className="ticket-actions">
                  {tk.document && (
                    <button type="button" className="btn btn-accent sm" onClick={() => onDownload(tk)}>
                      {t.download}
                    </button>
                  )}
                  {tk.status === 'done' && tk.rating == null && (
                    <button type="button" className="btn btn-teal sm" onClick={() => onRate(tk)}>
                      {t.rate}
                    </button>
                  )}
                  {tk.rating != null && (
                    <span className="mono rated">
                      {t.rated}: {'★'.repeat(tk.rating)}
                      <span className="dim">{'★'.repeat(5 - tk.rating)}</span>
                    </span>
                  )}
                </div>

                {tk.document && (
                  <div className="mono doc-hint">
                    {DOC_TYPES[tk.document.type]?.title || tk.document.type}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}
