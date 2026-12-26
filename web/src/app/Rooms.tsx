import { choresOf } from '../household/chores'
import { useMessages } from '../i18n'
import { Face } from '../ui/Face'
import { RoomIcon } from '../ui/RoomIcon'
import { useSession } from './context'
import { isEvening } from './LitHouse'
import { useNow } from './useDayline'

/**
 * The home cut open: under its roof every room, in the colour of who looks after it. The light is on where all is in
 * order, as the windows of Today. A tap opens the room.
 */
export function Rooms({ onOpen, children }: { onOpen: (area: string) => void; children?: React.ReactNode }) {
  const t = useMessages()
  const { household, person, today } = useSession()
  return (
    <div data-evening={isEvening(useNow()) || undefined} className="scene relative">
      <div className="relative z-1 mx-auto max-w-2xl">
        <svg aria-hidden viewBox="0 0 350 78" preserveAspectRatio="none" className="block h-20 w-full wide:h-24">
          <path d="M252 2h28v44h-28z" fill="var(--chimney)" />
          <path
            d="M66 20h218l58 52H8z"
            fill="var(--roof)"
            stroke="var(--roof)"
            strokeWidth="12"
            strokeLinejoin="round"
          />
        </svg>
        <p className="absolute inset-x-16 top-7 h-11 content-center text-center font-display text-xl leading-tight font-bold tracking-tight text-(--on-roof) wide:h-14">
          <span className="line-clamp-2">{household.name}</span>
        </p>
        <ul aria-label={t.areas} className="mx-2.5 flex flex-wrap gap-1.5 rounded-b-2xl bg-(--wall) p-1.5">
          {household.areas.map((a) => {
            const due = choresOf(household, a.id).filter((c) => c.day <= today).length
            const holder = person(a.holderIds[0])
            const detail = a.passing ? t.passing(person(a.passing.to)!.name) : t.toDo(due)
            return (
              <li key={a.id} className="flex min-w-0 grow basis-36">
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => onOpen(a.id)}
                  className="relative flex w-full flex-col overflow-hidden rounded-xl text-left active:opacity-90"
                  style={{
                    background: `var(--${holder?.hue ?? 'card'})`,
                    color: holder ? `var(--on-${holder.hue})` : 'var(--ink)',
                  }}
                >
                  {!due && <span aria-hidden className="lamp absolute inset-0" />}
                  <span className="relative flex min-h-14 w-full items-start justify-between gap-1 p-2.5 pb-0">
                    <span className="min-w-0">
                      <span className="block font-display text-lg leading-tight font-bold break-words">{a.name} </span>
                      <span className="block text-sm leading-tight">
                        {[a.home && household.homes?.[a.home], detail].filter(Boolean).join(' · ')}
                      </span>
                    </span>
                    <span className="flex shrink-0 -space-x-2">
                      {a.holderIds.length ? (
                        a.holderIds.slice(0, 2).map((id) => <Face key={id} person={person(id)!} />)
                      ) : (
                        <span className="rounded-full bg-well px-2.5 py-1 text-sm text-ink">{t.noOne}</span>
                      )}
                    </span>
                  </span>
                  <span aria-hidden className="relative mt-auto block w-full pt-1">
                    <span className="absolute inset-x-0 bottom-0 h-4 bg-current opacity-15" />
                    <RoomIcon name={a.name} className="relative mx-auto mb-1 block size-19" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      {children}
    </div>
  )
}
