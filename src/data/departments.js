/**
 * Матрица маршрутизации в ответственный отдел (PRD §5.3).
 * Ключ — intent из ответа модели.
 */

export const DEPARTMENTS = {
  'HR-сервис': { id: 'hr', color: '#F2A33C', short: 'HR' },
  'Расчётный отдел': { id: 'payroll', color: '#3FB6A8', short: 'Расчёт' },
  'ИТ-поддержка': { id: 'it', color: '#7BA7C4', short: 'ИТ' },
  'Отдел соцподдержки': { id: 'social', color: '#C08BC0', short: 'Соцпод.' },
  'Служба быта': { id: 'facility', color: '#96B37A', short: 'Быт' },
  'Отдел обучения': { id: 'training', color: '#D6B85A', short: 'Обучение' },
  'Служба ОТ и ПБ': { id: 'hse', color: '#E0563F', short: 'ОТ и ПБ' },
}

/** intent → { department, sla_hours, escalate } */
export const ROUTING = {
  кадровый: { department: 'HR-сервис', sla_hours: 8 },
  справка: { department: 'HR-сервис', sla_hours: 2 },
  отпуск: { department: 'HR-сервис', sla_hours: 4 },
  зарплата: { department: 'Расчётный отдел', sla_hours: 4 },
  доступ: { department: 'ИТ-поддержка', sla_hours: 4 },
  дмс: { department: 'Отдел соцподдержки', sla_hours: 8 },
  соцподдержка: { department: 'Отдел соцподдержки', sla_hours: 8 },
  быт: { department: 'Служба быта', sla_hours: 8 },
  обучение: { department: 'Отдел обучения', sla_hours: 24 },
  тб: { department: 'Служба ОТ и ПБ', sla_hours: 1, escalate: true },
  прочее: { department: 'HR-сервис', sla_hours: 8 },
}

export function routeIntent(intent) {
  return ROUTING[intent] || ROUTING.прочее
}

/** Базовая загрузка отделов за месяц — для вкладки «Путь сотрудника» (PRD §6, вкладка 2). */
export const DEPARTMENT_LOAD = [
  { department: 'HR-сервис', count: 4820 },
  { department: 'ИТ-поддержка', count: 3210 },
  { department: 'Расчётный отдел', count: 2140 },
  { department: 'Отдел соцподдержки', count: 1580 },
  { department: 'Служба быта', count: 1120 },
  { department: 'Отдел обучения', count: 560 },
  { department: 'Служба ОТ и ПБ', count: 170 },
]
