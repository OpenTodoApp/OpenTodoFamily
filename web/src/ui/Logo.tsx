import type { ReactNode } from 'react'

const frame = (
  <>
    <path d="M645 362h763a162 162 0 0 1 162 162v762" stroke="#0f7a5f" strokeWidth="161" />
    <path d="M362 645v763a162 162 0 0 0 162 162h762" stroke="currentColor" strokeWidth="161" />
  </>
)
const apps = '230 230 1472 1472'

/** The marks of the family's apps, as OpenTodo draws them (its web/src/ui/icons/brand.svg and family.svg, AGPL-3.0). */
const marks = {
  opentodo: [
    '2 2 20 20',
    <>
      <path d="M6 11.5 4.5 13v4.5a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V13L18 11.5" stroke="currentColor" strokeWidth="2.2" />
      <path d="m8 8 4 4 7.5-7.5" stroke="#12b886" strokeWidth="2.2" />
    </>,
  ],
  family: [
    apps,
    <>
      {frame}
      <path d="m641 948 194 194 415-415" stroke="#12b886" strokeWidth="145" />
    </>,
  ],
  read: [
    apps,
    <>
      {frame}
      <path d="M680 760h570M680 966h570M680 1172h360" stroke="#12b886" strokeWidth="130" />
    </>,
  ],
  wall: [
    apps,
    <>
      {frame}
      <g fill="#12b886">
        <rect x="650" y="690" width="280" height="560" rx="60" />
        <rect x="1010" y="690" width="280" height="220" rx="60" />
        <rect x="1010" y="990" width="280" height="260" rx="60" />
      </g>
    </>,
  ],
} satisfies Record<string, [string, ReactNode]>

export type MarkedApp = keyof typeof marks
/** Whether this version can draw an app. */
export const hasMark = (app: string): app is MarkedApp => Object.hasOwn(marks, app)

/** The mark, in the colours of the theme. */
export function Logo({ app = 'family', className }: { app?: MarkedApp; className?: string }) {
  const [viewBox, drawing] = marks[app]
  return (
    <svg viewBox={viewBox} aria-hidden className={className}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        {drawing}
      </g>
    </svg>
  )
}
