/** Two or three views of one place, side by side: links, one of them current. */
export function Segmented({
  label,
  views,
  current,
  className = '',
}: {
  label: string
  views: { value: string; href: string; text: string }[]
  current: string
  className?: string
}) {
  return (
    <nav aria-label={label} className={`flex rounded-xl bg-well p-1 ${className}`}>
      {views.map((v) => (
        <a
          key={v.value}
          href={v.href}
          aria-current={v.value === current ? 'page' : undefined}
          className="flex min-h-11 flex-1 items-center justify-center rounded-lg px-3 text-center font-medium text-soft aria-[current]:bg-card aria-[current]:text-ink"
        >
          {v.text}
        </a>
      ))}
    </nav>
  )
}
