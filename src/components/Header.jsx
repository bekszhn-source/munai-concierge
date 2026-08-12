/**
 * Шапка (PRD §6): логотип с модулем бітпес, название, слоган,
 * карточка пользователя, переключатель ҚАЗ / РУС.
 */

import { useState } from 'react'
import { OrnamentLogo } from './Ornament.jsx'
import { USER, COMPANY } from '../data/company.js'
import { getStoredKey, setStoredKey, isLiveConfigured } from '../agent/claude.js'

export default function Header({ t, lang, setLang, online }) {
  const [openKey, setOpenKey] = useState(false)
  const [keyInput, setKeyInput] = useState('')
  const [live, setLive] = useState(isLiveConfigured())

  const save = () => {
    setStoredKey(keyInput)
    setLive(isLiveConfigured())
    setKeyInput('')
    setOpenKey(false)
  }
  const clear = () => {
    setStoredKey('')
    setLive(false)
    setKeyInput('')
  }

  return (
    <header className="header">
      <div className="header-inner">
        <div className="brand">
          <span className="brand-mark">
            <OrnamentLogo size={30} />
          </span>
          <span className="brand-text">
            <span className="brand-name">{COMPANY.name}</span>
            <span className="brand-slogan">
              {COMPANY.slogan} — {t.slogan}
            </span>
          </span>
        </div>

        <div className="header-right">
          <button
            type="button"
            className={'mode-pill' + (live ? ' is-live' : '')}
            onClick={() => setOpenKey((v) => !v)}
            aria-expanded={openKey}
            title={live ? t.live : t.local}
          >
            <i className="dot" />
            {live ? t.live : t.local}
          </button>

          <div className="lang-switch" role="group" aria-label="ҚАЗ / РУС">
            <button
              type="button"
              className={lang === 'kz' ? 'is-active' : ''}
              onClick={() => setLang('kz')}
              aria-pressed={lang === 'kz'}
            >
              ҚАЗ
            </button>
            <span className="lang-sep" aria-hidden="true">/</span>
            <button
              type="button"
              className={lang === 'ru' ? 'is-active' : ''}
              onClick={() => setLang('ru')}
              aria-pressed={lang === 'ru'}
            >
              РУС
            </button>
          </div>

          <div className="user-card">
            <div className="user-avatar mono" aria-hidden="true">
              {USER.name.split(' ').map((w) => w[0]).join('')}
            </div>
            <div className="user-meta">
              <span className="user-name">{USER.name}</span>
              <span className="user-pos mono">
                {lang === 'kz' ? USER.positionKz : USER.position} · {USER.field}
              </span>
            </div>
          </div>
        </div>
      </div>

      {!online && <div className="offline-bar mono">{t.offline}</div>}

      {openKey && (
        <div className="key-panel">
          <div className="key-panel-inner">
            <h3>{t.apiTitle}</h3>
            <p>{t.apiLead}</p>
            <div className="key-row">
              <input
                type="password"
                className="key-input mono"
                placeholder="sk-ant-…"
                value={keyInput}
                onChange={(e) => setKeyInput(e.target.value)}
                autoComplete="off"
                spellCheck="false"
              />
              <button type="button" className="btn btn-accent" onClick={save} disabled={!keyInput.trim()}>
                {t.apiSave}
              </button>
              {getStoredKey() && (
                <button type="button" className="btn btn-ghost" onClick={clear}>
                  {t.apiClear}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  )
}
