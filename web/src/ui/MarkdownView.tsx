// A text of the home, shown as it was written (OpenSpec `text-as-it-was-written`). Elements only, never an HTML
// string. A check list is read here and ticked in OpenTodo.

import { Fragment, type ReactNode, useId } from 'react'
import { type Block, type Inline, LINK_REL, parseInline, parseMarkdown } from './markdown'

const inline = (nodes: Inline[]): ReactNode =>
  nodes.map((n, i) => {
    switch (n.t) {
      case 'text':
        return <Fragment key={i}>{n.v}</Fragment>
      case 'br':
        return <br key={i} />
      case 'code':
        return (
          <code key={i} className="rounded bg-tint px-1">
            {n.v}
          </code>
        )
      case 'em':
        return <em key={i}>{inline(n.c)}</em>
      case 'strong':
        return <strong key={i}>{inline(n.c)}</strong>
      case 'strike':
        return <s key={i}>{inline(n.c)}</s>
      case 'link':
        return (
          <a key={i} href={n.href} target="_blank" rel={LINK_REL} className="text-link underline">
            {inline(n.c)}
          </a>
        )
    }
  })

function CheckItem({ done, children }: { done: boolean | null; children: ReactNode }) {
  const id = useId()
  return (
    <li className="flex items-start gap-2">
      {done !== null && (
        <input type="checkbox" disabled checked={done} aria-labelledby={id} className="mt-1 size-4 shrink-0" />
      )}
      <div id={id} className={`min-w-0 space-y-2 ${done ? 'line-through opacity-70' : ''}`}>
        {children}
      </div>
    </li>
  )
}

function block(b: Block, i: number): ReactNode {
  switch (b.t) {
    case 'p':
      return <p key={i}>{inline(b.c)}</p>
    case 'h':
      return (
        <h4 key={i} className="font-semibold">
          {inline(b.c)}
        </h4>
      )
    case 'pre':
      return (
        <pre key={i} className="overflow-x-auto rounded bg-tint p-2 text-left text-sm">
          {b.v}
        </pre>
      )
    case 'quote':
      return (
        <blockquote key={i} className="space-y-2 border-l-2 border-edge pl-3 text-left text-soft">
          {b.c.map(block)}
        </blockquote>
      )
    case 'list': {
      const List = b.ordered ? 'ol' : 'ul'
      // A check list has boxes where the others have marks.
      const boxes = b.checks.some((c) => c !== null)
      return (
        <List
          key={i}
          start={b.ordered ? b.start : undefined}
          className={`space-y-1 text-left ${boxes ? '' : b.ordered ? 'list-decimal pl-5' : 'list-disc pl-5'}`}
        >
          {b.items.map((item, j) =>
            boxes ? (
              <CheckItem key={j} done={b.checks[j]}>
                {item.map(block)}
              </CheckItem>
            ) : (
              <li key={j}>{item.map(block)}</li>
            ),
          )}
        </List>
      )
    }
  }
}

export function Markdown({ source, className = '' }: { source: string; className?: string }) {
  return <div className={`space-y-2 break-words ${className}`}>{parseMarkdown(source).map(block)}</div>
}

/** For a line that is part of something else, such as an ingredient: emphasis and links, no blocks. */
export function MarkdownLine({ source }: { source: string }) {
  return <>{inline(parseInline(source))}</>
}
