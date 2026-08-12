/**
 * Локальный агент — работает без сети и без ключа API (PRD §6 «офлайн-режим», §14 «фолбэк»).
 * Пять функций из PRD §5: консультант, классификатор, сборщик, исполнитель, приёмщик обратной связи.
 *
 * Возвращает объект строго в формате PRD §5.5:
 * { reply, intent, source, urgency, needs_more, ticket, document }
 */

import { KB, ESCALATION_TRIGGERS } from '../data/knowledge.js'
import { routeIntent } from '../data/departments.js'
import { DOC_TYPES, MATPOMOSH_RATES, MRP_2025 } from '../data/documents.js'
import { USER } from '../data/company.js'

const norm = (s) =>
  (s || '')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/[.,!?;:()"«»\-—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const has = (t, ...words) => words.some((w) => t.includes(w))
const hasAll = (t, ...words) => words.every((w) => t.includes(w))

/** Глаголы-маркеры заявки: отличают «вопрос» от «просьбы сделать» */
const REQUEST_VERBS = [
  'нужн', 'нужен', 'надо', 'хочу', 'прошу', 'оформ', 'сделай', 'дайте', 'дай ',
  'получить', 'выдай', 'подать', 'запросить', 'требуется', 'закажи', 'закаж',
  'помоги', 'можно ли получить', 'как получить', 'керек', 'қажет',
]
const isRequest = (t) => has(t, ...REQUEST_VERBS)

// ─────────────────────────── определение типа документа ───────────────────────────

const DOC_MATCHERS = [
  {
    type: 'справка_с_места_работы',
    test: (t) =>
      (has(t, 'справк', 'анықтама') &&
        has(t, 'с места работ', 'место работ', 'посольств', 'виз', 'школ', 'садик',
          'детский сад', 'суд', 'трудоустройств', 'подтвердить работ')) ||
      hasAll(t, 'справк', 'работа'),
  },
  {
    type: 'справка_о_доходах',
    test: (t) =>
      has(t, 'справк', 'анықтама') &&
      has(t, 'доход', 'банк', 'зарплат', 'кредит', 'ипотек', 'займ', 'заработн', 'ндфл'),
  },
  {
    type: 'заявление_на_матпомощь',
    test: (t) =>
      has(t, 'матпомощ', 'материальн помощ', 'материальную помощь', 'матеріальн') ||
      (has(t, 'помощ', 'выплат', 'көмек') &&
        has(t, 'рожден', 'родил', 'брак', 'свадьб', 'смерт', 'похорон', 'лечен', 'операц')),
  },
  {
    type: 'заявление_на_отпуск',
    test: (t) =>
      has(t, 'отпуск', 'демалыс') &&
      (isRequest(t) || has(t, 'заявлен', 'взять', 'уйти', 'уехать', 'планиру')),
  },
  // «справка» без уточнения — по умолчанию самая частая, о доходах
  { type: 'справка_о_доходах', test: (t) => has(t, 'справк') && isRequest(t) },
]

function detectDocType(t) {
  for (const m of DOC_MATCHERS) if (m.test(t)) return m.type
  return null
}

// ─────────────────── заявки без документа (доступы, быт, ДМС, обучение) ───────────────────

const SERVICE_MATCHERS = [
  {
    intent: 'доступ',
    test: (t) =>
      has(t, 'доступ', '1с', '1c', 'sap', 'сап', 'логин', 'парол', 'учетн', 'учётн',
        'не могу зайти', 'не пускает', 'эцп', 'почт', 'ноутбук', 'компьютер', 'планшет'),
    slots: [
      {
        key: 'systems',
        q: 'К каким системам нужен доступ — 1С:ЗУП, SAP PM, корпоративная почта, что-то ещё?',
        qKz: 'Қандай жүйелерге рұқсат қажет — 1С:ЗУП, SAP PM, корпоративтік пошта?',
        hint: '1С:ЗУП · SAP PM · почта · VPN',
      },
    ],
    title: (v) => `Оформление доступа: ${v.systems}`,
  },
  {
    intent: 'дмс',
    test: (t) => has(t, 'дмс', 'полис', 'страхов', 'стоматолог', 'медосмотр', 'клиник'),
    slots: [
      {
        key: 'details',
        q: 'Уточните запрос по ДМС — нужен полис на руки, направление в клинику или подключение семьи?',
        qKz: 'ЕМС бойынша сұранысты нақтылаңыз — полис, клиникаға жолдама әлде отбасын қосу?',
        hint: 'полис · направление · подключение семьи',
      },
    ],
    title: (v) => `ДМС: ${v.details}`,
  },
  {
    intent: 'соцподдержка',
    test: (t) => has(t, 'путевк', 'путёвк', 'лагер', 'санатор', 'декрет', 'детям'),
    slots: [
      {
        key: 'details',
        q: 'Уточните: путёвка ребёнку, санаторий или другой вид поддержки?',
        qKz: 'Нақтылаңыз: балаға жолдама, санаторий әлде басқа қолдау түрі?',
        hint: 'детский лагерь · санаторий · иное',
      },
    ],
    title: (v) => `Соцподдержка: ${v.details}`,
  },
  {
    intent: 'быт',
    test: (t) =>
      has(t, 'общежит', 'комнат', 'питан', 'столов', 'спецодежд', 'сиз', 'постел',
        'душ', 'прачечн', 'wi-fi', 'wifi', 'сломал', 'не работает', 'холодно', 'протек'),
    slots: [
      {
        key: 'details',
        q: 'Опишите, что именно нужно исправить или выдать, и номер блока.',
        qKz: 'Нені түзету немесе беру керектігін және блок нөмірін жазыңыз.',
        hint: 'например: не работает душ, блок 3-14',
      },
    ],
    title: (v) => `Служба быта: ${v.details}`,
  },
  {
    intent: 'обучение',
    test: (t) => has(t, 'обучен', 'курс', 'аттестац', 'разряд', 'квалификац', 'учеб', 'экзамен'),
    slots: [
      {
        key: 'details',
        q: 'На какое обучение или аттестацию хотите записаться?',
        qKz: 'Қандай оқытуға немесе аттестацияға жазылғыңыз келеді?',
        hint: 'аттестация на разряд · курс повышения',
      },
    ],
    title: (v) => `Обучение: ${v.details}`,
  },
]

// ───────────────────────────── справочник ─────────────────────────────

function lookupKB(t) {
  let best = null
  let bestScore = 0
  for (const e of KB) {
    let score = 0
    for (const k of e.kw) if (t.includes(k)) score += k.length >= 6 ? 3 : 2
    if (score > bestScore) {
      bestScore = score
      best = e
    }
  }
  return bestScore >= 2 ? best : null
}

function checkEscalation(t) {
  for (const [intent, cfg] of Object.entries(ESCALATION_TRIGGERS)) {
    if (has(t, ...cfg.kw)) return { intent, ...cfg }
  }
  return null
}

// ───────────────────────── формирование документа ─────────────────────────

const MONTHLY_GROSS = Math.round(USER.salary * 1.3) // оклад + вахтовая надбавка 30 %

function buildDocument(type, values) {
  const base = {
    employee: USER.name,
    position: USER.position,
    tabNumber: USER.tabNumber,
    iin: USER.iin,
    department: USER.department,
    field: USER.field,
    hiredAt: USER.hiredAt,
  }

  if (type === 'справка_о_доходах') {
    const months = parseInt(String(values.period).match(/\d+/)?.[0] || '6', 10)
    const m = [3, 6, 12].includes(months) ? months : 6
    return {
      type,
      fields: {
        ...base,
        bank: values.bank,
        months: m,
        monthlyAvg: MONTHLY_GROSS,
        total: MONTHLY_GROSS * m,
        tax: Math.round(MONTHLY_GROSS * m * 0.1),
        purpose: `для предоставления в ${values.bank}`,
      },
    }
  }

  if (type === 'справка_с_места_работы') {
    return { type, fields: { ...base, purpose: values.purpose, salary: MONTHLY_GROSS } }
  }

  if (type === 'заявление_на_отпуск') {
    const days = parseInt(String(values.days).match(/\d+/)?.[0] || '30', 10)
    return {
      type,
      fields: {
        ...base,
        startDate: values.startDate,
        days: Math.min(days, 30),
        mainDays: Math.min(days, 24),
        extraDays: Math.max(0, Math.min(days, 30) - 24),
      },
    }
  }

  if (type === 'заявление_на_матпомощь') {
    const t = norm(values.reason)
    const rate = MATPOMOSH_RATES.find((r) => has(t, ...r.kw)) || {
      label: values.reason,
      mrp: 50,
    }
    return {
      type,
      fields: {
        ...base,
        reason: rate.label,
        mrp: rate.mrp,
        amount: rate.mrp * MRP_2025,
      },
    }
  }

  return { type, fields: base }
}

// ─────────────────────────────── ответы ───────────────────────────────

const ack = (kz) =>
  kz ? 'Қабылдандым. ' : 'Принял. '

function askSlot(slot, kz) {
  const q = kz && slot.qKz ? slot.qKz : slot.q
  return slot.hint ? `${q}\n\n${slot.hint}` : q
}

/**
 * Главная точка входа.
 * @param {string} input     сообщение сотрудника
 * @param {object} session   { pending: {kind, type, intent, values, slots, idx} | null }
 * @param {string} lang      'ru' | 'kz'
 */
export function runLocalAgent(input, session = {}, lang = 'ru') {
  const kz = lang === 'kz'
  const t = norm(input)
  const pending = session.pending || null

  // ── 0. Отмена незавершённого сбора
  if (pending && has(t, 'отмен', 'не надо', 'забудь', 'стоп', 'болдырм')) {
    return {
      reply: kz ? 'Жарайды, өтінімді жойдым.' : 'Хорошо, заявку отменил. Чем ещё помочь?',
      intent: 'прочее',
      source: null,
      urgency: 'low',
      needs_more: false,
      ticket: null,
      document: null,
      session: { pending: null },
    }
  }

  // ── 1. Эскалация — проверяется всегда первой (PRD §5.1)
  const esc = checkEscalation(t)
  if (esc && !pending) {
    const route = routeIntent(esc.intent === 'тб' ? 'тб' : 'зарплата')
    return {
      reply: `${esc.reason}\n\nСрок реакции — ${route.sla_hours} ч. С вами свяжутся напрямую.`,
      intent: esc.intent === 'тб' ? 'тб' : 'зарплата',
      source: esc.source,
      urgency: 'high',
      needs_more: false,
      escalated: true,
      ticket: {
        title: input.trim().slice(0, 90),
        department: route.department,
        sla_hours: route.sla_hours,
      },
      document: null,
      session: { pending: null },
    }
  }

  // ── 2. Продолжение сбора данных (функция «Сборщик»)
  if (pending) {
    const values = { ...pending.values, [pending.slots[pending.idx].key]: input.trim() }
    const nextIdx = pending.idx + 1

    if (nextIdx < pending.slots.length) {
      return {
        reply: ack(kz) + askSlot(pending.slots[nextIdx], kz),
        intent: pending.intent,
        source: null,
        urgency: 'low',
        needs_more: true,
        ticket: null,
        document: null,
        session: { pending: { ...pending, values, idx: nextIdx } },
      }
    }

    // все слоты собраны → исполнитель
    const route = routeIntent(pending.intent)
    const isDoc = pending.kind === 'doc'
    const cfg = isDoc ? DOC_TYPES[pending.type] : null
    const title = isDoc ? cfg.ticketTitle : pending.titleFn(values)
    const document = isDoc ? buildDocument(pending.type, values) : null

    const summary = Object.entries(values)
      .map(([, v]) => v)
      .join(' · ')

    return {
      reply: isDoc
        ? `Готово. Заявка сформирована и направлена в ${route.department}, срок — ${route.sla_hours} ч.\n\n${cfg.title} уже готова: ${summary}. Нажмите «Скачать документ» — бланк с реквизитами Oil Infinity откроется на печать.`
        : `Готово. Заявка направлена в ${route.department}, срок — ${route.sla_hours} ч.\n\nЧто передал: ${summary}.`,
      intent: pending.intent,
      source: isDoc ? cfg.source || null : null,
      urgency: 'medium',
      needs_more: false,
      ticket: { title, department: route.department, sla_hours: route.sla_hours },
      document,
      session: { pending: null },
    }
  }

  // ── 3. Приветствие
  if (t.length < 24 && has(t, 'привет', 'салам', 'здравств', 'сәлем', 'салем', 'добрый', 'ассалам')) {
    return {
      reply: kz
        ? `Сәлеметсіз бе, ${USER.name.split(' ')[0]}! Мен — Мұнай Консьержбін. Анықтама, демалыс, рұқсат немесе әлеуметтік қолдау бойынша сұраңыз.`
        : `Здравствуйте, ${USER.name.split(' ')[0]}! Я Мұнай Консьерж. Спрашивайте про справки, отпуск, доступы, ДМС, оплату и быт на вахте — отвечаю по документам компании и сразу оформляю заявку.`,
      intent: 'прочее',
      source: null,
      urgency: 'low',
      needs_more: false,
      ticket: null,
      document: null,
      session: { pending: null },
    }
  }

  // ── 4. Запрос документа (исполнитель + сборщик)
  const docType = detectDocType(t)
  if (docType) {
    const cfg = DOC_TYPES[docType]
    const intent = docType.startsWith('справка') ? 'справка' :
      docType === 'заявление_на_отпуск' ? 'отпуск' : 'соцподдержка'

    // часть слотов может быть уже названа в первом сообщении
    const values = {}
    let idx = 0
    if (docType === 'справка_о_доходах') {
      const bank = ['halyk', 'халык', 'kaspi', 'каспи', 'отбасы', 'форте', 'forte',
        'jusan', 'жусан', 'bcc', 'бцк'].find((b) => t.includes(b))
      if (bank) {
        values.bank = bank[0].toUpperCase() + bank.slice(1)
        idx = 1
      }
    }

    return {
      reply: askSlot(cfg.slots[idx], kz),
      intent,
      source: null,
      urgency: 'low',
      needs_more: true,
      ticket: null,
      document: null,
      session: {
        pending: { kind: 'doc', type: docType, intent, values, slots: cfg.slots, idx },
      },
    }
  }

  // ── 5. Сервисная заявка без документа
  for (const s of SERVICE_MATCHERS) {
    if (s.test(t)) {
      // если это вопрос «как устроено», а не просьба — сначала пробуем справочник
      const kbHit = lookupKB(t)
      if (kbHit && !isRequest(t)) break

      return {
        reply: askSlot(s.slots[0], kz),
        intent: s.intent,
        source: null,
        urgency: 'low',
        needs_more: true,
        ticket: null,
        document: null,
        session: {
          pending: {
            kind: 'service',
            intent: s.intent,
            values: {},
            slots: s.slots,
            idx: 0,
            titleFn: s.title,
          },
        },
      }
    }
  }

  // ── 6. Консультант: ответ по справочнику со ссылкой на документ
  const hit = lookupKB(t)
  if (hit) {
    return {
      reply: hit.answer,
      intent: hit.intent,
      source: hit.source,
      urgency: 'low',
      needs_more: false,
      ticket: null,
      document: null,
      session: { pending: null },
    }
  }

  // ── 7. Нет в справочнике → не придумываем, оформляем заявку человеку (PRD §5.1)
  const route = routeIntent('прочее')
  return {
    reply: kz
      ? `Бұл сұрақ анықтамалықта жоқ, сондықтан ойдан шығармаймын. ${route.department} маманына өтінім рәсімдедім, мерзімі — ${route.sla_hours} сағат.`
      : `Этого нет в справочнике компании, а придумывать ответ я не буду. Оформил заявку специалисту ${route.department}, срок ответа — ${route.sla_hours} ч. Как только специалист ответит, вы увидите это в «Моих заявках».`,
    intent: 'прочее',
    source: null,
    urgency: 'medium',
    needs_more: false,
    ticket: {
      title: input.trim().slice(0, 90),
      department: route.department,
      sla_hours: route.sla_hours,
    },
    document: null,
    session: { pending: null },
  }
}
