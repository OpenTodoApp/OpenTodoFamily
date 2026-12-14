import { ExternalLink } from 'lucide-react'
import type { ReactNode } from 'react'

/** A link out of the app. Nothing is loaded from there until someone opens it. */
export function Away({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className ?? 'flex min-h-12 items-center justify-between gap-3 px-4 py-2'}
    >
      {children}
      {!className && <ExternalLink aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />}
    </a>
  )
}
