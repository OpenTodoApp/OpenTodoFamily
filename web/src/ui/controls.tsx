import { useEffect, useId, useRef, type ComponentProps, type ReactNode } from 'react'
import { X, type LucideIcon } from 'lucide-react'
import { useMessages } from '../i18n'

const kinds = {
  main: 'bg-act text-on-act',
  /** An answer that waits beside others like it, such as taking one of several chores. */
  soft: 'bg-tint text-ink',
  plain: 'bg-well text-ink',
  quiet: 'text-link',
}

export function Button({
  kind = 'plain',
  className = '',
  ...props
}: ComponentProps<'button'> & { kind?: keyof typeof kinds }) {
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 rounded-full px-5 py-2 font-medium active:scale-97 motion-safe:transition-transform disabled:opacity-50 ${kinds[kind]} ${className}`}
    />
  )
}

const rounds = {
  /** A finger's size: in rows, beside headings, in the corner of a sheet. */
  m: 'size-11',
  /** The one main action of a screen, floating over it. */
  l: 'size-16 shadow-lg',
}
const roundKinds = { quiet: 'text-soft', main: 'bg-act text-on-act' }
const iconSizes = { s: 'size-4', m: 'size-5', l: 'size-6' }

/** A round button that is only an icon. Its `label` is what a screen reader says, and is required. */
export function IconButton({
  icon: Icon,
  label,
  kind = 'quiet',
  size = 'm',
  iconSize = size === 'l' ? 'l' : 'm',
  href,
  className = '',
  ...props
}: {
  icon: LucideIcon
  label: string
  kind?: keyof typeof roundKinds
  size?: keyof typeof rounds
  /** Larger at the top of a screen, beside a face; smaller for a cross that takes one thing off. */
  iconSize?: keyof typeof iconSizes
  /** Makes it a link. */
  href?: string
} & Omit<ComponentProps<'button'>, 'children'>) {
  const classes = `grid shrink-0 place-items-center rounded-full active:opacity-80 disabled:opacity-30 ${rounds[size]} ${roundKinds[kind]} ${className}`
  const icon = <Icon aria-hidden className={iconSizes[iconSize]} strokeWidth={1.75} />
  if (href)
    return (
      <a href={href} aria-label={label} className={classes}>
        {icon}
      </a>
    )
  return (
    <button type="button" aria-label={label} {...props} className={classes}>
      {icon}
    </button>
  )
}

/** A choice among a few, or one of a row of places, such as the lists. Pressed or current, it is tinted. */
export const chip =
  'flex min-h-11 items-center gap-2 rounded-full border border-line bg-card px-4 py-2 aria-[current]:border-link aria-[current]:bg-tint aria-pressed:border-link aria-pressed:bg-tint disabled:text-soft'

export function Chips<T extends string>({
  label,
  options,
  value,
  onChange,
  small,
}: {
  label: string
  options: { value: T; label: string }[]
  value: T | undefined
  onChange: (value: T) => void
  /** Four in one row on a phone. */
  small?: boolean
}) {
  return (
    <div role="group" aria-label={label} className={`flex flex-wrap ${small ? 'gap-1.5 text-sm' : 'gap-2'}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`${chip} ${small ? 'grow justify-center px-3!' : ''}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** A sheet from the bottom of a phone, a box in the middle of a larger screen. */
export function Sheet({ title, onClose, children }: { title: ReactNode; onClose: () => void; children: ReactNode }) {
  const t = useMessages()
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-[2rem] bg-page text-ink sm:m-auto sm:max-w-xl sm:rounded-[2rem]"
    >
      <div className="flex flex-col gap-5 p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <header className="flex items-start justify-between gap-3">
          <h2 id={id} className="min-w-0 pt-1 font-display text-2xl leading-tight font-bold tracking-tight break-words">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="grid size-11 shrink-0 place-items-center rounded-full text-soft"
          >
            <X aria-hidden className="size-5" strokeWidth={1.75} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
