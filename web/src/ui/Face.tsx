import { Users } from 'lucide-react'
import { useState } from 'react'
import type { Person } from '../household/types'
import { faceIcons, isFaceIcon } from './icons'

const sizes = { s: 'size-8', m: 'size-11', l: 'size-14', xl: 'size-20', xxl: 'size-40' }

/** A person: their photo, or their drawing in their colour, read out as their name. */
export function Face({ person, size = 's', hidden }: { person: Person; size?: keyof typeof sizes; hidden?: boolean }) {
  const Drawing = isFaceIcon(person.icon) ? faceIcons[person.icon] : null
  /** A photo that could not be loaded. */
  const [lost, setLost] = useState<string>()
  const photo = person.photo !== lost && person.photo
  return (
    <span
      role="img"
      aria-label={person.name}
      aria-hidden={hidden}
      className={`grid shrink-0 overflow-hidden place-items-center rounded-full leading-none font-semibold select-none ${sizes[size]}`}
      style={{ background: `var(--${person.hue})`, color: `var(--on-${person.hue})` }}
    >
      {photo ? (
        <img src={photo} alt="" onError={() => setLost(photo)} className="size-full object-cover" />
      ) : Drawing ? (
        <Drawing aria-hidden className="size-[55%]" strokeWidth={1.75} />
      ) : (
        <span aria-hidden>{[...person.name][0]}</span>
      )}
    </span>
  )
}

/** A face with its name under it, as a button that is on or off. */
export function FaceButton({
  face,
  name,
  ...props
}: { face: React.ReactNode; name: string } & React.ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className="flex w-19 flex-col items-center gap-1 rounded-xl px-1 py-2 text-sm text-soft aria-pressed:bg-tint aria-pressed:font-medium aria-pressed:text-ink"
    >
      {face}
      <span className="w-full truncate text-center">{name}</span>
    </button>
  )
}

/** Faces to choose one from. */
export function FacePicker({
  people,
  chosen,
  onPick,
  anyone,
  label,
}: {
  people: Person[]
  /** A person's id, null for anyone, undefined when nothing is chosen. */
  chosen?: string | null
  onPick: (id: string | null) => void
  /** Offers "anyone" first, with this text. */
  anyone?: string
  label: string
}) {
  const item = (id: string | null, face: React.ReactNode, name: string) => (
    <FaceButton key={id ?? 'anyone'} aria-pressed={chosen === id} onClick={() => onPick(id)} face={face} name={name} />
  )
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {anyone !== undefined &&
        item(
          null,
          <span
            aria-hidden
            className="grid size-11 place-items-center rounded-full border border-dashed border-edge text-soft"
          >
            <Users className="size-[50%]" strokeWidth={1.75} />
          </span>,
          anyone,
        )}
      {people.map((p) => item(p.id, <Face person={p} size="m" hidden />, p.name))}
    </div>
  )
}
