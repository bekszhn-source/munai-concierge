/**
 * Вкладка «Информация» — справочник компании для сотрудника.
 * Тот же источник данных, что и у агента (src/data/knowledge.js):
 * что читает человек глазами — то же самое отвечает агент, расхождений быть не может.
 */

import { useMemo, useState } from 'react'
import { KB, TOPICS } from '../data/knowledge.js'

export default function InfoTab({ t, lang, onAsk }) {
  const kz = lang === 'kz'
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(TOPICS[0].id)

  const query = q.trim().toLowerCase()

  const groups = useMemo(() => {
    return TOPICS.map((topic) => ({
      ...topic,
      items: KB.filter(
        (e) =>
          e.topic === topic.id &&
          (!query ||
            e.answer.toLowerCase().includes(query) ||
            e.source.toLowerCase().includes(query) ||
            e.kw.some((k) => k.includes(query)))
      ),
    })).filter((g) => g.items.length > 0)
  }, [query])

  return (
    <div className="info">
      <section className="panel">
        <h2 className="panel-title">{t.infoTitle}</h2>
        <p className="panel-lead">{t.infoLead}</p>

        <input
          className="info-search"
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t.infoSearch}
          aria-label={t.infoSearch}
        />

        <div className="topic-chips">
          {TOPICS.map((topic) => (
            <button
              key={topic.id}
              type="button"
              className={'chip' + (open === topic.id && !query ? ' is-active' : '')}
              onClick={() => {
                setQ('')
                setOpen(topic.id)
              }}
            >
              {kz ? topic.titleKz : topic.title}
            </button>
          ))}
        </div>
      </section>

      {groups.length === 0 && (
        <section className="panel">
          <p className="empty">{t.infoNothing}</p>
        </section>
      )}

      {groups
        .filter((g) => query || g.id === open)
        .map((g) => (
          <section className="panel" key={g.id}>
            <h3 className="topic-title">{kz ? g.titleKz : g.title}</h3>
            <div className="articles">
              {g.items.map((e) => (
                <article className="article" key={e.id}>
                  <p>{e.answer}</p>
                  <div className="article-foot">
                    <span className="mono article-src">{e.source}</span>
                    <button
                      type="button"
                      className="btn btn-ghost sm"
                      onClick={() => onAsk(e.kw.find((k) => k.length > 5) || e.answer.slice(0, 40))}
                    >
                      {t.askAgent}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
        ))}

      <section className="panel note-panel">
        <p className="mono note">{t.infoNote}</p>
      </section>
    </div>
  )
}
