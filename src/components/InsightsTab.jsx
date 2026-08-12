/**
 * Вкладка 3 «ИИ-инсайты» (PRD §6) — почему это ИИ, а не форма заявки.
 */

import { INSIGHTS, HOURLY_LOAD } from '../data/company.js'

export default function InsightsTab({ t, lang }) {
  const kz = lang === 'kz'
  const max = Math.max(...HOURLY_LOAD.map((h) => h.v))

  return (
    <div className="insights">
      <section className="panel">
        <h2 className="panel-title">{t.insightsTitle}</h2>
        <div className="insight-cards">
          {INSIGHTS.map((i) => (
            <article className="insight" key={i.figure}>
              <div className="insight-figure mono">{i.figure}</div>
              <div className="insight-body">
                <div className="insight-block">
                  <span className="mono label">{t.finding}</span>
                  <p>{kz ? i.findingKz : i.finding}</p>
                </div>
                <div className="insight-block">
                  <span className="mono label accent">{t.recommendation}</span>
                  <p>{kz ? i.recommendationKz : i.recommendation}</p>
                </div>
              </div>
              <div className="insight-effect mono">{i.effect}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">{t.peakTitle}</h2>
        <p className="panel-lead">{t.peakLead}</p>
        <div className="hours">
          {HOURLY_LOAD.map((h) => {
            const night = ['22', '00', '02'].includes(h.h)
            return (
              <div className="hour" key={h.h}>
                <div className="hour-track">
                  <div
                    className={'hour-fill' + (night ? ' is-peak' : '')}
                    style={{ height: `${(h.v / max) * 100}%` }}
                  />
                </div>
                <span className="mono hour-label">{h.h}</span>
              </div>
            )
          })}
        </div>
        <div className="hours-legend mono">
          <span className="hl hl-work" /> 09:00–18:00 — HR на месте
          <span className="hl hl-peak" /> 21:00–02:00 — пик, HR не работает
        </div>
      </section>
    </div>
  )
}
