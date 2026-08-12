/**
 * Данные компании, пользователя и метрик (PRD §1, §6, §7).
 * Компания вымышленная, цифры смоделированы по отраслевым бенчмаркам —
 * это проговаривается открыто на защите (PRD §1).
 */

export const COMPANY = {
  name: 'Oil Infinity',
  slogan: 'Мұнай Консьерж',
  employees: 6800,
  rotational: 4900,
  fields: 3,
  hrTeam: 32,
  turnover: 24,
}

/** Основной пользователь — PRD §4 */
export const USER = {
  name: 'Ерлан Сағынов',
  position: 'Оператор ДНГ 5 разряда',
  positionKz: 'МГӨ операторы, 5-разряд',
  field: 'Кашаган-2',
  tabNumber: 'ОИ-48213',
  iin: '870412300XXX',
  shiftDay: 14,
  shiftLength: 28,
  hiredAt: '12.03.2021',
  salary: 612000,
  department: 'Цех добычи нефти и газа №2',
}

/** Метрики «было / стало» — PRD §7 */
export const METRICS = {
  enps: { before: -8, after: 34 },
  resolutionTime: { before: '4.3 дня', after: '1.8 ч' },
  autoClosed: { before: '—', after: 61 },
  turnover: { before: 24, after: 18 },
}

/**
 * База отзывов пилота — от неё пересчитывается eNPS (PRD §5.4).
 * Шкала 1–5: 5 = промоутер, 4 = нейтрал, 1–3 = детрактор.
 * (35 − 15) / 59 × 100 ≈ 34 — совпадает с METRICS.enps.after.
 */
export const ENPS_BASE = { promoters: 35, passives: 9, detractors: 15 }

/** Пять этапов пути сотрудника — PRD §6, вкладка 2 */
export const JOURNEY = [
  {
    stage: 'Найм',
    stageKz: 'Жалдау',
    pain: 'документы возит курьер',
    painKz: 'құжаттарды курьер тасиды',
    before: '12 дн',
    after: '3 дн',
    beforeValue: 12,
    afterValue: 3,
  },
  {
    stage: 'Онбординг',
    stageKz: 'Онбординг',
    pain: 'доступы вручную',
    painKz: 'рұқсаттар қолмен',
    before: '9 дн',
    after: '1 дн',
    beforeValue: 9,
    afterValue: 1,
  },
  {
    stage: 'Работа на вахте',
    stageKz: 'Вахтадағы жұмыс',
    pain: 'нет канала связи с HR',
    painKz: 'HR-мен байланыс арнасы жоқ',
    before: '21 дн',
    after: '2 мин',
    beforeValue: 21,
    afterValue: 0.0014,
  },
  {
    stage: 'Развитие',
    stageKz: 'Даму',
    pain: 'обучение мимо вахтовиков',
    painKz: 'оқыту вахташыларға жетпейді',
    before: '18 % охват',
    after: '74 %',
    beforeValue: 18,
    afterValue: 74,
    higherIsBetter: true,
  },
  {
    stage: 'Удержание',
    stageKz: 'Ұстап қалу',
    pain: 'уходят молча',
    painKz: 'үнсіз кетеді',
    before: 'текучка 24 %',
    after: '18 %',
    beforeValue: 24,
    afterValue: 18,
  },
]

/** ИИ-инсайты — PRD §6, вкладка 3 */
export const INSIGHTS = [
  {
    figure: '38 %',
    finding:
      'Обращения по доступам — все от первой вахты, заявку подаёт мастер вручную',
    findingKz:
      'Рұқсат бойынша өтініштер — барлығы бірінші вахтадан, өтінімді шебер қолмен береді',
    recommendation: 'Автовыдача доступов при оформлении на вахту',
    recommendationKz: 'Вахтаға рәсімдеу кезінде рұқсаттарды автоматты беру',
    effect: '−9 дней онбординга',
  },
  {
    figure: '3.2×',
    finding: 'Пик обращений 21:00–02:00, HR в это время не работает',
    findingKz: 'Өтініштер шыңы 21:00–02:00, HR бұл уақытта жұмыс істемейді',
    recommendation:
      'Агент закрывает ночной поток, утром HR получает разобранную очередь',
    recommendationKz:
      'Агент түнгі ағынды жабады, таңертең HR сұрыпталған кезек алады',
    effect: '61 % без человека',
  },
  {
    figure: '−6 п.п.',
    finding: 'eNPS проседает с 3-й по 5-ю вахту, в обращениях — обучение и рост',
    findingKz:
      'eNPS 3-ші мен 5-ші вахта аралығында төмендейді, өтініштерде — оқыту мен өсу',
    recommendation: 'Наставничество с третьей вахты',
    recommendationKz: 'Үшінші вахтадан бастап тәлімгерлік',
    effect: 'текучка 24 % → 18 %',
  },
]

/** Экономика — PRD §7 */
export const ECONOMICS = {
  requestsPerMonth: 13600,
  minutesPerRequest: 25,
  hrHoursPerMonth: 5700,
  savedHours: 3400,
  savedFte: 21,
  fewerReplacements: 290,
}

/** Ночной пик обращений — визуализация инсайта №2 */
export const HOURLY_LOAD = [
  { h: '06', v: 12 }, { h: '08', v: 24 }, { h: '10', v: 31 }, { h: '12', v: 28 },
  { h: '14', v: 22 }, { h: '16', v: 26 }, { h: '18', v: 38 }, { h: '20', v: 64 },
  { h: '22', v: 96 }, { h: '00', v: 88 }, { h: '02', v: 47 }, { h: '04', v: 18 },
]
