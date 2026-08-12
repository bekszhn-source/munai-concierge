/**
 * Отзыв сотрудника после закрытия заявки (PRD §5.4).
 * Оценка сразу пересчитывает eNPS на вкладке «Путь сотрудника» —
 * это замыкание клиентской петли на сотруднике.
 */

import { useState } from 'react'

export default function RatingModal({ t, ticket, onSubmit, onClose }) {
  const [score, setScore] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  if (!ticket) return null

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal rate-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={t.rateTitle}
      >
        <div className="modal-head">
          <div>
            <h2>{t.rateTitle}</h2>
            <p>{t.rateLead}</p>
          </div>
          <button type="button" className="btn btn-ghost sm" onClick={onClose}>
            {t.close}
          </button>
        </div>

        <div className="rate-ticket mono">
          {t.ticketNo}
          {ticket.id} · {ticket.department}
        </div>

        <div className="stars" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              className={'star' + ((hover || score) >= n ? ' is-on' : '')}
              onClick={() => setScore(n)}
              onMouseEnter={() => setHover(n)}
              aria-label={`${n}`}
              aria-pressed={score === n}
            >
              ★
            </button>
          ))}
        </div>

        <textarea
          className="rate-comment"
          rows={3}
          placeholder={t.rateComment}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />

        <button
          type="button"
          className="btn btn-accent wide"
          disabled={!score}
          onClick={() => onSubmit(ticket, score, comment)}
        >
          {t.rateSend}
        </button>
      </div>
    </div>
  )
}
