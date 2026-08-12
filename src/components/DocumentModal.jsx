/**
 * Готовый бланк с шапкой Oil Infinity (PRD §5.2).
 * Выгрузка в PDF — через печать браузера, без библиотек.
 */

import { OrnamentLogo } from './Ornament.jsx'
import { COMPANY } from '../data/company.js'
import { DOC_TYPES, formatDate, formatMoney, makeDocNumber } from '../data/documents.js'

function Rows({ items }) {
  return (
    <table className="doc-table">
      <tbody>
        {items.map(([k, v]) => (
          <tr key={k}>
            <td className="doc-k">{k}</td>
            <td className="doc-v">{v}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Body({ doc }) {
  const f = doc.fields
  if (doc.type === 'справка_о_доходах') {
    return (
      <>
        <p className="doc-lead">
          Настоящая справка выдана <b>{f.employee}</b>, ИИН {f.iin}, в том, что он работает
          в {COMPANY.name} в должности «{f.position}», {f.department}, месторождение {f.field},
          с {f.hiredAt} по настоящее время.
        </p>
        <Rows
          items={[
            ['Табельный номер', f.tabNumber],
            ['Период', `последние ${f.months} мес.`],
            ['Среднемесячный доход (брутто)', formatMoney(f.monthlyAvg)],
            ['Совокупный доход за период', formatMoney(f.total)],
            ['Удержано ИПН', formatMoney(f.tax)],
            ['Назначение', f.purpose],
          ]}
        />
        <p className="doc-note">
          Доход включает должностной оклад и вахтовую надбавку 30 % согласно Положению об
          оплате труда, п. 3.2. Справка действительна 30 календарных дней.
        </p>
      </>
    )
  }

  if (doc.type === 'справка_с_места_работы') {
    return (
      <>
        <p className="doc-lead">
          Настоящая справка выдана <b>{f.employee}</b>, ИИН {f.iin}, в том, что он действительно
          работает в {COMPANY.name} с {f.hiredAt} по настоящее время.
        </p>
        <Rows
          items={[
            ['Должность', f.position],
            ['Подразделение', f.department],
            ['Месторождение', f.field],
            ['Табельный номер', f.tabNumber],
            ['Режим работы', 'вахтовый метод, 28/28'],
            ['Среднемесячный доход', formatMoney(f.salary)],
            ['Место предоставления', f.purpose],
          ]}
        />
        <p className="doc-note">Справка выдана для предоставления по месту требования.</p>
      </>
    )
  }

  if (doc.type === 'заявление_на_отпуск') {
    return (
      <>
        <p className="doc-lead">
          Прошу предоставить ежегодный оплачиваемый трудовой отпуск продолжительностью{' '}
          <b>{f.days} календарных дней</b> с <b>{f.startDate}</b>.
        </p>
        <Rows
          items={[
            ['Заявитель', f.employee],
            ['Должность', f.position],
            ['Подразделение', f.department],
            ['Табельный номер', f.tabNumber],
            ['Основной отпуск', `${f.mainDays} к. д.`],
            ['Дополнительный за вредность', `${f.extraDays} к. д.`],
          ]}
        />
        <p className="doc-note">
          Основание: Правила внутреннего трудового распорядка, п. 7.1. Отпуск присоединяется
          к междувахтовому отдыху. Отпускные выплачиваются не позднее чем за 3 рабочих дня
          до начала отпуска.
        </p>
      </>
    )
  }

  return (
    <>
      <p className="doc-lead">
        Прошу оказать материальную помощь по основанию «<b>{f.reason}</b>».
      </p>
      <Rows
        items={[
          ['Заявитель', f.employee],
          ['Должность', f.position],
          ['Подразделение', f.department],
          ['Табельный номер', f.tabNumber],
          ['Размер выплаты', `${f.mrp} МРП`],
          ['Сумма к выплате', formatMoney(f.amount)],
        ]}
      />
      <p className="doc-note">
        Основание: Положение о социальной поддержке, п. 2.1. Выплата в течение 10 рабочих дней
        после подачи подтверждающего документа.
      </p>
    </>
  )
}

export default function DocumentModal({ t, ticket, onClose }) {
  if (!ticket?.document) return null
  const cfg = DOC_TYPES[ticket.document.type]
  const number = makeDocNumber(ticket.id)

  return (
    <div className="modal-backdrop" onClick={onClose} role="presentation">
      <div
        className="modal doc-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={cfg?.title}
      >
        <div className="modal-head no-print">
          <div>
            <h2>{t.docTitle}</h2>
            <p>{t.docLead}</p>
          </div>
          <button type="button" className="btn btn-ghost sm" onClick={onClose}>
            {t.close}
          </button>
        </div>

        <div className="doc-sheet" id="print-area">
          <header className="doc-head">
            <div className="doc-brand">
              <span className="doc-mark">
                <OrnamentLogo size={26} />
              </span>
              <div>
                <div className="doc-company">{COMPANY.name}</div>
                <div className="doc-req">
                  ТОО «Oil Infinity» · БИН 210340012345 · г. Астана, пр. Мәңгілік Ел, 12
                </div>
              </div>
            </div>
            <div className="doc-num mono">
              <div>№ {number}</div>
              <div>от {formatDate()}</div>
            </div>
          </header>

          <div className="doc-rule" />

          <h1 className="doc-title">{cfg?.title}</h1>

          <Body doc={ticket.document} />

          <div className="doc-sign">
            <div>
              <div className="doc-sign-role">
                {cfg?.kind === 'заявление' ? 'Заявитель' : 'Начальник службы HR-сервиса'}
              </div>
              <div className="doc-sign-line" />
              <div className="doc-sign-name mono">
                {cfg?.kind === 'заявление' ? ticket.document.fields.employee : 'А. Ж. Тұрсынова'}
              </div>
            </div>
            <div className="doc-stamp mono">
              СФОРМИРОВАНО
              <br />
              МҰНАЙ КОНСЬЕРЖ
              <br />
              {formatDate()}
            </div>
          </div>
        </div>

        <div className="modal-foot no-print">
          <button type="button" className="btn btn-accent" onClick={() => window.print()}>
            {t.print}
          </button>
        </div>
      </div>
    </div>
  )
}
