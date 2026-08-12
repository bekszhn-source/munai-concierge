/**
 * Вкладка 2 «Путь сотрудника» (PRD §6) — что получает компания.
 * eNPS пересчитывается от реальных отзывов (PRD §5.4).
 */

import { KoshkarCorner } from './Ornament.jsx'
import { METRICS, JOURNEY, ECONOMICS } from '../data/company.js'
import { DEPARTMENT_LOAD, DEPARTMENTS } from '../data/departments.js'

function Metric({ label, value, sub, before, accent, pulse }) {
  return (
    <div className={'metric' + (pulse ? ' is-pulse' : '')}>
      <KoshkarCorner />
      <div className="metric-label mono label">{label}</div>
      <div className={'metric-value ' + (accent || '')}>{value}</div>
      {sub && <div className="metric-sub mono">{sub}</div>}
      {before != null && (
        <div className="metric-before mono">
          было <s>{before}</s>
        </div>
      )}
    </div>
  )
}

export default function JourneyTab({ t, lang, enps, enpsPulse, ticketsByDept }) {
  const kz = lang === 'kz'
  const maxLoad = Math.max(...DEPARTMENT_LOAD.map((d) => d.count))

  return (
    <div className="journey">
      <section className="panel">
        <h2 className="panel-title">{t.metricsTitle}</h2>
        <div className="metrics">
          <Metric
            label={t.enps}
            value={(enps > 0 ? '+' : '') + enps}
            before={METRICS.enps.before}
            accent="accent"
            pulse={enpsPulse}
            sub={kz ? 'пікірлерден қайта саналады' : 'пересчитывается от отзывов'}
          />
          <Metric
            label={t.resolution}
            value={METRICS.resolutionTime.after}
            before={METRICS.resolutionTime.before}
            accent="teal"
          />
          <Metric label={t.autoClosed} value={METRICS.autoClosed.after + ' %'} accent="teal" />
          <Metric
            label={t.turnover}
            value={METRICS.turnover.after + ' %'}
            before={METRICS.turnover.before + ' %'}
            accent="teal"
          />
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">{t.journeyTitle}</h2>
        <div className="stages">
          {JOURNEY.map((s) => {
            const max = Math.max(s.beforeValue, s.afterValue)
            const wBefore = s.higherIsBetter
              ? (s.beforeValue / max) * 100
              : 100
            const wAfter = s.higherIsBetter
              ? (s.afterValue / max) * 100
              : Math.max(2, (s.afterValue / s.beforeValue) * 100)
            return (
              <div className="stage" key={s.stage}>
                <div className="stage-head">
                  <span className="stage-name">{kz ? s.stageKz : s.stage}</span>
                  <span className="stage-pain mono">{kz ? s.painKz : s.pain}</span>
                </div>
                <div className="stage-bars">
                  <div className="scale-row">
                    <span className="mono scale-tag was">{t.was}</span>
                    <div className="scale-track">
                      <div className="scale-fill was" style={{ width: `${wBefore}%` }} />
                    </div>
                    <span className="mono scale-val was">{s.before}</span>
                  </div>
                  <div className="scale-row">
                    <span className="mono scale-tag now">{t.now}</span>
                    <div className="scale-track">
                      <div className="scale-fill now" style={{ width: `${wAfter}%` }} />
                    </div>
                    <span className="mono scale-val now">{s.after}</span>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className="panel">
        <h2 className="panel-title">{t.loadTitle}</h2>
        <p className="panel-lead">{t.loadLead}</p>
        <div className="load">
          {DEPARTMENT_LOAD.map((d) => {
            const mine = ticketsByDept[d.department] || 0
            const dep = DEPARTMENTS[d.department] || {}
            return (
              <div className="load-row" key={d.department}>
                <span className="load-name">{d.department}</span>
                <div className="load-track">
                  <div
                    className="load-fill"
                    style={{ width: `${(d.count / maxLoad) * 100}%`, background: dep.color }}
                  />
                  {mine > 0 && (
                    <div
                      className="load-mine"
                      style={{ left: `${(d.count / maxLoad) * 100}%` }}
                      title={`${t.yours}: ${mine}`}
                    />
                  )}
                </div>
                <span className="mono load-count">
                  {d.count.toLocaleString('ru-RU')}
                  {mine > 0 && <b className="mine-tag"> +{mine}</b>}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="panel econ-panel">
        <h2 className="panel-title">{t.econTitle}</h2>
        <div className="econ">
          <div className="econ-item">
            <b className="mono">{ECONOMICS.requestsPerMonth.toLocaleString('ru-RU')}</b>
            <span>{t.econRequests}</span>
          </div>
          <div className="econ-arrow" aria-hidden="true">→</div>
          <div className="econ-item">
            <b className="mono">{ECONOMICS.hrHoursPerMonth.toLocaleString('ru-RU')}</b>
            <span>{t.econHours}</span>
          </div>
          <div className="econ-arrow" aria-hidden="true">→</div>
          <div className="econ-item is-key">
            <b className="mono">{ECONOMICS.savedHours.toLocaleString('ru-RU')}</b>
            <span>{t.econSaved}</span>
          </div>
          <div className="econ-arrow" aria-hidden="true">=</div>
          <div className="econ-item is-key">
            <b className="mono">{ECONOMICS.savedFte}</b>
            <span>{t.econFte}</span>
          </div>
        </div>
      </section>
    </div>
  )
}
