import type { ReactNode } from 'react'
import type { Household } from '../household/types'
import { dayFor } from '../household/chores'
import { Drawing } from '../ui/Drawing'
import { useSession } from './context'
import { useNow } from './useDayline'

/** The order in which the windows light up: here and there, as in a real house. */
const order = [5, 2, 0, 7, 3, 4, 1, 6]

/**
 * How many windows are lit: one for each chore done today, whoever did it, and all of them when nothing is left. The
 * last one waits for that. It starts again every day, and no number is written anywhere.
 */
export function litWindows(household: Household, personId: string, today: string) {
  const { mine, anyones, others, done } = dayFor(household, personId, today)
  return mine.length + anyones.length + others.length === 0 ? order.length : Math.min(done.length, order.length - 1)
}

/** From late afternoon the sky is another one. */
export const isEvening = (now: number) => {
  const hour = new Date(now).getHours()
  return hour >= 17 || hour < 5
}

/** The home itself, 390 by 250, with its windows lit by the chores of today. The hills go on to both sides. */
export function House({ children }: { children?: ReactNode }) {
  const { household, personId, today } = useSession()
  const lit = litWindows(household, personId, today)
  return (
    <>
      <Drawing name="house" className="absolute size-full overflow-visible" />
      <svg viewBox="0 0 390 250" className="absolute size-full overflow-visible">
        <circle cx="352" cy="84" r="20" fill="var(--star)" />
        {order.map((_, i) => {
          const [x, y] = [146 + (i % 4) * 41, 132 + (i >> 2) * 44]
          return (
            <g key={i} fill="var(--frame)">
              <rect
                className="window"
                x={x}
                y={y}
                width="28"
                height="32"
                rx="6"
                style={{ fill: order.indexOf(i) < lit ? '#ffc93c' : 'var(--unlit)' }}
                data-lit={order.indexOf(i) < lit || undefined}
              />
              <path d={`M${x + 12.5} ${y}h3v32h-3zM${x} ${y + 14.5}h28v3h-28z`} />
              <rect x={x - 3} y={y + 31} width="34" height="5" rx="2.5" />
            </g>
          )
        })}
        {children}
      </svg>
    </>
  )
}

/** The day outside, behind the title of every place: the home itself on Today, and elsewhere what the place is about. */
export function Outside({ thing }: { thing?: string | false }) {
  const evening = isEvening(useNow()) || undefined
  const today = thing === undefined
  return (
    <div
      aria-hidden
      data-evening={evening}
      className={`scene pointer-events-none absolute inset-x-0 top-0 overflow-hidden ${today ? 'h-43 wide:h-[224px]' : 'h-24 wide:h-28'}`}
      style={{ background: 'var(--sky)' }}
    >
      {today ? (
        <div className="absolute right-[-3.5rem] bottom-0 h-[250px] w-[390px] origin-bottom scale-58 wide:right-[20%] wide:scale-80">
          <House>
            <path
              d="M-1600 232c300-14 500 14 800 2s520-12 800 2c60 2 128-14 196-12s130-14 194-2c300 20 600-10 1600 6v40H-1600z"
              fill="var(--page)"
            />
          </House>
        </div>
      ) : (
        <div className="absolute right-0 bottom-0 h-[100px] w-[390px] wide:right-[20%]">
          <Drawing name="hills" className="absolute size-full overflow-visible" />
          {thing && <Drawing name={thing} className="absolute right-19 bottom-2.5 size-15 wide:right-8 wide:size-18" />}
        </div>
      )}
    </div>
  )
}
