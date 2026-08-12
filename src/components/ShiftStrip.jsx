/**
 * Вахтовая полоса (PRD §6, §8.3).
 * 28 делений внутри орнаментной рамки, текущий день подсвечен.
 * Единственная анимация на весь сайт: лента прочерчивается слева направо
 * за 1.5 с и останавливается на дне 14. `prefers-reduced-motion` уважается.
 */

import { useEffect, useState } from 'react'
import { USER } from '../data/company.js'

export default function ShiftStrip({ t }) {
  const total = USER.shiftLength
  const current = USER.shiftDay
  // Полоса стартует уже заполненной: если анимация не запустится
  // (скрытая вкладка, отключённый rAF, prefers-reduced-motion) — она всё равно верна.
  const [drawn, setDrawn] = useState(current)

  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (reduced || document.hidden) {
      setDrawn(current)
      return
    }
    setDrawn(0)
    const start = performance.now()
    const duration = 1500
    let raf
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration)
      // мягкое замедление к 14-му дню
      const eased = 1 - Math.pow(1 - p, 3)
      setDrawn(eased * current)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    // Страховка: в фоновой вкладке rAF не тикает — полоса обязана дорисоваться всё равно.
    const fallback = setTimeout(() => setDrawn(current), duration + 200)

    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(fallback)
    }
  }, [current])

  return (
    <section className="shift" aria-label={`${t.shiftLabel}, ${t.shiftDay} ${current} ${t.shiftOf} ${total}`}>
      <div className="shift-head">
        <span className="mono label">{t.shiftLabel}</span>
        <span className="mono shift-counter">
          {t.shiftDay} <b>{current}</b> {t.shiftOf} {total}
        </span>
      </div>

      <div className="shift-frame">
        <div className="shift-cells" role="presentation">
          {Array.from({ length: total }, (_, i) => {
            const day = i + 1
            const filled = drawn >= day - 0.999
            const partial = drawn > day - 1 && drawn < day
            return (
              <span
                key={day}
                className={
                  'shift-cell' +
                  (filled ? ' is-filled' : '') +
                  (day === current ? ' is-current' : '')
                }
                style={partial ? { '--fill': `${(drawn - (day - 1)) * 100}%` } : undefined}
              >
                {day === current && <i className="shift-pin" />}
              </span>
            )
          })}
        </div>
      </div>

    </section>
  )
}
