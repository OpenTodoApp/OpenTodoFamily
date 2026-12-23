import type { ComponentProps, ReactNode } from 'react'

/** The small grey words above a group of things, or above a field that is not a text field. */
export const labelClass = 'text-sm font-medium text-soft'
/** The heading of a section: as small as a label, or in the display letters where the new look is. */
export const headingClass = `${labelClass} living:font-display living:text-xl living:font-bold living:tracking-tight living:text-ink`

/**
 * Things under a small heading, with room for one quiet action beside it. The action never makes the heading taller,
 * so a section with one looks like a section without.
 */
export function Section({
  title,
  action,
  level = 2,
  className = '',
  children,
  ...props
}: {
  /** Missing: the section has no heading, and should have an `aria-label`. */
  title?: ReactNode
  /** Beside the heading: a `SectionAction`. */
  action?: ReactNode
  level?: 2 | 3
  children: ReactNode
} & Omit<ComponentProps<'section'>, 'title'>) {
  const Heading = level === 2 ? 'h2' : 'h3'
  return (
    <section {...props} className={`flex flex-col gap-2 ${className}`}>
      {title !== undefined &&
        (action ? (
          <div className="flex items-center justify-between gap-3 px-1">
            <Heading className={headingClass}>{title}</Heading>
            {action}
          </div>
        ) : (
          <Heading className={`px-1 ${headingClass}`}>{title}</Heading>
        ))}
      {children}
    </section>
  )
}

/** The one action beside the heading of a section, such as Add. As tall as a finger, as high as the heading. */
export function SectionAction({ className = '', ...props }: ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className={`-my-3 -mr-3 flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-link active:opacity-80 ${className}`}
    />
  )
}

/** A link, or a button, that reads as a link: a quiet way somewhere, with its icon. */
export const quiet = 'flex min-h-11 items-center gap-2 self-start px-1 font-medium text-link active:opacity-80'

/** A white surface on the grey page. */
export function Card({ className = '', ...props }: ComponentProps<'div'>) {
  return <div {...props} className={`rounded-card bg-card p-4 ${className}`} />
}

const listClass = 'divide-y divide-line overflow-hidden rounded-card bg-card'

/** Rows on one card, with a line between them. Each child is an `<li>`. */
export function CardList({ ordered, className = '', ...props }: { ordered?: boolean } & ComponentProps<'ul'>) {
  return ordered ? (
    <ol {...(props as ComponentProps<'ol'>)} className={`${listClass} ${className}`} />
  ) : (
    <ul {...props} className={`${listClass} ${className}`} />
  )
}

/** What a place says when there is nothing in it, and what to do then. */
export function Empty({ above, action, children }: { above?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-card p-6 text-center">
      {above}
      <p className="text-balance text-soft">{children}</p>
      {action}
    </div>
  )
}

const rowClass = 'flex w-full items-center gap-3 px-4 py-2 text-left'

/**
 * One row of a `CardList`: something at the start, a title with a line under it, something at the end. With
 * `onClick` it is a button, with `href` a link, else just a row.
 */
export function Row({
  start,
  title,
  detail,
  end,
  onClick,
  href,
  opens,
  compact,
  className = '',
}: {
  /** An icon or a face, at the start. */
  start?: ReactNode
  title: ReactNode
  /** Smaller and grey, under the title. */
  detail?: ReactNode
  /** A face, a number or an arrow, at the end. */
  end?: ReactNode
  onClick?: () => void
  href?: string
  /** Opens a sheet. */
  opens?: boolean
  /** 48 pixels high instead of 56, for a row of one line among many, as in the settings. */
  compact?: boolean
  className?: string
}) {
  const inside = (
    <>
      {start}
      <span className="min-w-0 flex-1">
        <span className="block break-words">{title}</span>
        {detail && <span className="block text-sm text-soft">{detail}</span>}
      </span>
      {end}
    </>
  )
  const classes = `${rowClass} ${compact ? 'min-h-12' : 'min-h-14'} ${className}`
  if (href)
    return (
      <a href={href} className={classes}>
        {inside}
      </a>
    )
  if (onClick)
    return (
      <button type="button" aria-haspopup={opens ? 'dialog' : undefined} onClick={onClick} className={classes}>
        {inside}
      </button>
    )
  return <div className={classes}>{inside}</div>
}

/** A field that is not a text field, such as faces or chips, under its name. */
export function Field({
  name,
  as: Name = 'p',
  children,
  className = '',
}: {
  name: ReactNode
  /** A heading when the field is a part of a sheet of its own. */
  as?: 'p' | 'h3'
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <Name className={labelClass}>{name}</Name>
      {children}
    </div>
  )
}
