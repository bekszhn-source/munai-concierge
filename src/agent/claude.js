/**
 * Вызов модели через /v1/messages (PRD §9).
 *
 * Ограничение из PRD §9: ключ API нельзя размещать во фронтенде.
 * Поэтому здесь два режима:
 *   1) proxy  — VITE_AGENT_PROXY указывает на бэкенд-прокси, ключ остаётся на сервере;
 *   2) direct — ключ вводится демонстратором в браузере и живёт только в localStorage.
 * Если ни один не настроен или запрос упал — вызывающий код уходит в локальный агент
 * (PRD §14, «падает сеть на защите»).
 */

import { KB, ESCALATION_TRIGGERS } from '../data/knowledge.js'
import { ROUTING } from '../data/departments.js'
import { DOC_TYPES } from '../data/documents.js'
import { USER, COMPANY } from '../data/company.js'

const MODEL = 'claude-sonnet-5'
const KEY_STORAGE = 'oi.anthropic.key'

export const getStoredKey = () => localStorage.getItem(KEY_STORAGE) || ''
export const setStoredKey = (k) =>
  k ? localStorage.setItem(KEY_STORAGE, k.trim()) : localStorage.removeItem(KEY_STORAGE)

const PROXY = import.meta.env.VITE_AGENT_PROXY || ''

export const isLiveConfigured = () => Boolean(PROXY || getStoredKey())

/** Справочник целиком закладывается в системный промпт (PRD §5.1). */
function buildSystemPrompt() {
  const kb = KB.map((e) => `- [${e.intent}] ${e.answer}\n  Источник: ${e.source}`).join('\n')
  const routing = Object.entries(ROUTING)
    .map(([i, r]) => `${i} → ${r.department}, SLA ${r.sla_hours} ч${r.escalate ? ', ЭСКАЛАЦИЯ' : ''}`)
    .join('\n')
  const docs = Object.entries(DOC_TYPES)
    .map(([k, v]) => `${k}: обязательные поля — ${v.slots.map((s) => s.key).join(', ')}`)
    .join('\n')
  const escalations = Object.entries(ESCALATION_TRIGGERS)
    .map(([k, v]) => `${k}: ${v.reason} Источник: ${v.source}`)
    .join('\n')

  return `Ты — «Мұнай Консьерж», ИИ-агент единого окна сотрудника компании ${COMPANY.name} (добыча и первичная переработка нефти, ${COMPANY.employees} сотрудников, ${COMPANY.rotational} вахтовиков).

СОБЕСЕДНИК
${USER.name}, ${USER.position}, месторождение ${USER.field}, табельный ${USER.tabNumber}, день ${USER.shiftDay} из ${USER.shiftLength} вахты. Пишет с телефона, слабый интернет, часто ночью. Отвечай коротко и по делу, без канцелярита и без воды.

ТВОИ ПЯТЬ ФУНКЦИЙ
1. Консультант — отвечаешь по справочнику ниже.
2. Классификатор — определяешь категорию и срочность.
3. Сборщик — задаёшь уточняющие вопросы по одному, пока не хватает данных.
4. Исполнитель — формируешь заявку и готовый документ, направляешь в отдел.
5. Приёмщик обратной связи — после закрытия просишь оценку.

СПРАВОЧНИК КОМПАНИИ
${kb}

ЖЁСТКИЕ ПРАВИЛА
- Чего нет в справочнике — НЕ ПРИДУМЫВАЙ. Оформи заявку человеку: needs_more=false, ticket на профильный отдел, source=null.
- В каждом фактическом ответе указывай source — точный пункт документа компании.
- Категории «тб» и зарплатные споры ты не закрываешь сам: urgency=high, ticket в профильный отдел.
${escalations}
- Работаешь с обезличенными данными, за контур компании ничего не уходит.
- Не выдумывай суммы, сроки и нормы, которых нет в справочнике.

МАРШРУТИЗАЦИЯ
${routing}

ДОКУМЕНТЫ, КОТОРЫЕ ТЫ ФОРМИРУЕШЬ
${docs}
Заполняй document только когда собраны все обязательные поля.

ФОРМАТ ОТВЕТА
Возвращай СТРОГО один JSON-объект, без markdown, без \`\`\`, без пояснений до и после:
{"reply":"текст сотруднику","intent":"кадровый|отпуск|справка|зарплата|доступ|дмс|соцподдержка|быт|обучение|тб|прочее","source":"Положение …, п. X.Y или null","urgency":"low|medium|high","needs_more":true|false,"ticket":null,"document":null}
При needs_more=false и наличии заявки: ticket={"title":"…","department":"…","sla_hours":N}
При готовом документе: document={"type":"справка_о_доходах|справка_с_места_работы|заявление_на_отпуск|заявление_на_матпомощь","fields":{…}}
Пока данных не хватает: needs_more=true, ticket=null, document=null, и в reply ровно один уточняющий вопрос.`
}

/** Срезает markdown-обёртку и достаёт первый JSON-объект (PRD §14). */
export function parseAgentJson(raw) {
  if (!raw) return null
  let s = String(raw).trim()
  s = s.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim()
  const start = s.indexOf('{')
  const end = s.lastIndexOf('}')
  if (start === -1 || end === -1 || end < start) return null
  try {
    const o = JSON.parse(s.slice(start, end + 1))
    if (!o || typeof o.reply !== 'string') return null
    return {
      reply: o.reply,
      intent: o.intent || 'прочее',
      source: o.source || null,
      urgency: ['low', 'medium', 'high'].includes(o.urgency) ? o.urgency : 'low',
      needs_more: Boolean(o.needs_more),
      ticket: o.ticket && o.ticket.title ? o.ticket : null,
      document: o.document && o.document.type ? o.document : null,
    }
  } catch {
    return null
  }
}

/**
 * @param {Array<{role:'user'|'assistant', content:string}>} history
 * @returns {Promise<object|null>} ответ в формате PRD §5.5 либо null — тогда фолбэк
 */
export async function askClaude(history, { signal } = {}) {
  const key = getStoredKey()
  if (!PROXY && !key) return null

  const url = PROXY || 'https://api.anthropic.com/v1/messages'
  const headers = { 'content-type': 'application/json' }
  if (!PROXY) {
    headers['x-api-key'] = key
    headers['anthropic-version'] = '2023-06-01'
    // разрешает вызов напрямую из браузера — только для демо-режима
    headers['anthropic-dangerous-direct-browser-access'] = 'true'
  }

  const body = {
    model: MODEL,
    max_tokens: 900,
    system: buildSystemPrompt(),
    messages: history.slice(-12).map((m) => ({ role: m.role, content: m.content })),
  }

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20000)
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: signal || controller.signal,
    })
    if (!res.ok) return null
    const data = await res.json()
    const text = data?.content?.map?.((c) => c.text || '').join('') ?? data?.text ?? ''
    return parseAgentJson(text)
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
  }
}
