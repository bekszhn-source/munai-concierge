/**
 * Орнамент «бітпес» — казахский меандр, бесконечная лента без начала и конца (PRD §8.1).
 * Рисуется один раз как SVG-паттерн и переиспользуется.
 *
 * Применяется ровно в трёх местах:
 *   1. логотип — один модуль,
 *   2. разделители между блоками — лента 2 px, прозрачность 25 %,
 *   3. рамка вахтовой полосы.
 * Фоны, рамки вокруг всего и орнамент в кнопках — запрещены.
 */

/** Один модуль бітпес, собранный в квадратную «бесконечность» — знак Oil Infinity. */
export function OrnamentLogo({ size = 34 }) {
  return (
    <svg
      className="orn-logo"
      width={size * 1.7}
      height={size}
      viewBox="0 0 48 28"
      aria-hidden="true"
      focusable="false"
    >
      <g
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="square"
        strokeLinejoin="miter"
      >
        <path d="M24 14 H14 V6 H6 V22 H18 V14" />
        <path d="M24 14 H34 V22 H42 V6 H30 V14" />
      </g>
    </svg>
  )
}

/** Разделитель между блоками: лента 2 px, прозрачность 25 %. */
export function OrnamentDivider({ className = '' }) {
  return (
    <div className={`orn-divider ${className}`} aria-hidden="true">
      <svg width="100%" height="18" preserveAspectRatio="none">
        <defs>
          <pattern
            id="bitpes-band"
            width="24"
            height="18"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M0 16 H24 M3 16 V4 H21 V12 H9 V7 H16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="square"
            />
          </pattern>
        </defs>
        <rect width="100%" height="18" fill="url(#bitpes-band)" />
      </svg>
    </div>
  )
}

/** Уголок «қошқар мүйіз» — еле заметный, только на карточках метрик (PRD §8.1). */
export function KoshkarCorner() {
  return (
    <svg className="koshkar" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <g fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
        <path d="M38 2 C 28 2, 26 10, 30 14 C 33 17, 38 15, 36 10" />
        <path d="M38 2 C 38 12, 32 18, 24 20" />
      </g>
    </svg>
  )
}
