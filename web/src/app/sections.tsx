import { ArrowDown, ArrowUp, Ellipsis, LayoutList, Plus, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { mealtimes, sectionsOf } from '../household/sections'
import { itemKey } from '../household/shopping'
import type { ListItem, Section } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { useSay } from '../ui/Toast'
import { useSession } from './context'

const round = 'grid size-11 shrink-0 place-items-center rounded-full text-soft disabled:opacity-30'

/** Opens the sections of a list. An empty `list` is Shopping. */
export function SectionsButton({ list }: { list: string }) {
  const t = useMessages()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" aria-label={list ? t.sections : t.aisles} onClick={() => setOpen(true)} className={round}>
        <LayoutList aria-hidden className="size-5" strokeWidth={1.75} />
      </button>
      {open && <SectionsSheet list={list} onClose={() => setOpen(false)} />}
    </>
  )
}

/** The sections of a list, to name, order, add and remove: aisles, mealtimes, or a list's own. */
export function SectionsSheet({ list, onClose }: { list: string; onClose: () => void }) {
  const t = useMessages()
  const { act, household } = useSession()
  const sections = sectionsOf(household, list) ?? []
  const meals = list === mealtimes
  const [title, another] = meals ? [t.meals, t.newMealtime] : list ? [t.sections, t.newSection] : [t.aisles, t.newAisle]
  const ready = meals ? t.mealtimes.filter((m) => !sections.some((s) => itemKey(s.name) === itemKey(m))) : []
  const [name, setName] = useState('')
  /** What happened last. A toast would be behind this sheet. */
  const [line, setLine] = useState<{ text: string; undo?: () => void }>()

  const free = (name: string, but?: string) => {
    const key = itemKey(name)
    const taken = key === itemKey(t.noSection) || sections.some((s) => s.id !== but && itemKey(s.name) === key)
    setLine(taken ? { text: t.errors.name_taken } : undefined)
    return !taken
  }
  const move = (from: number, to: number) => {
    const order = sections.map((s) => s.id)
    order.splice(to, 0, ...order.splice(from, 1))
    act({ type: 'orderSections', list, order })
  }
  const row = (s: Section, i: number) => (
    <li key={s.id} className="flex min-h-12 items-center pr-1">
      <input
        // A refused or undone name shows as it is again.
        key={s.name}
        aria-label={t.sectionName(s.name)}
        defaultValue={s.name}
        autoComplete="off"
        enterKeyHint="done"
        onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        onBlur={(e) => {
          const to = e.target.value.trim()
          if (to === s.name) return
          if (!to || !free(to, s.id) || !act({ type: 'renameSection', list, section: s.id, name: to }))
            e.target.value = s.name
        }}
        className="min-h-12 min-w-0 flex-1 rounded-xl bg-transparent pl-4"
      />
      <button
        type="button"
        aria-label={t.up(s.name)}
        disabled={i === 0}
        onClick={() => move(i, i - 1)}
        className={round}
      >
        <ArrowUp aria-hidden className="size-5" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        aria-label={t.down(s.name)}
        disabled={i === sections.length - 1}
        onClick={() => move(i, i + 1)}
        className={round}
      >
        <ArrowDown aria-hidden className="size-5" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        aria-label={t.removeSection(s.name)}
        onClick={() =>
          setLine({
            text: meals ? t.removed(s.name) : t.notOnList(s.name),
            undo: act({ type: 'removeSection', list, section: s.id }),
          })
        }
        className={round}
      >
        <X aria-hidden className="size-4" strokeWidth={1.75} />
      </button>
    </li>
  )

  return (
    <Sheet title={title} onClose={onClose}>
      {sections.length > 0 && <ol className="divide-y divide-line rounded-card bg-card">{sections.map(row)}</ol>}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (!name.trim() || !free(name)) return
          act({ type: 'addSection', list, name })
          setName('')
        }}
        className="flex items-center rounded-xl border border-edge bg-card pr-1"
      >
        <input
          aria-label={another}
          placeholder={another}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
          enterKeyHint="done"
          className="min-h-12 min-w-0 flex-1 rounded-xl px-4 placeholder:text-soft"
        />
        {name.trim() && (
          <button
            type="submit"
            aria-label={t.add}
            className="grid size-11 place-items-center rounded-full bg-act text-on-act"
          >
            <Plus aria-hidden className="size-5" strokeWidth={2} />
          </button>
        )}
      </form>
      {ready.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {ready.map((name) => (
            <Button
              key={name}
              onClick={() => {
                setLine(undefined)
                act({ type: 'addSection', list, name })
              }}
              className="flex items-center gap-1.5"
            >
              <Plus aria-hidden className="size-4" strokeWidth={2} />
              {name}
            </Button>
          ))}
        </div>
      )}
      <div role="status" className={line ? 'flex min-h-11 flex-wrap items-center gap-x-2' : 'sr-only'}>
        {line?.text}
        {line?.undo && (
          <Button
            kind="quiet"
            onClick={() => {
              line.undo?.()
              setLine(undefined)
            }}
          >
            {t.undo}
          </Button>
        )}
      </div>
    </Sheet>
  )
}

/** The end of a row: takes the thing off, or first asks where it should go when the list has sections. */
export function ItemEnd({ item, sections }: { item: ListItem; sections: Section[] }) {
  const t = useMessages()
  const say = useSay()
  const { act } = useSession()
  const [open, setOpen] = useState(false)
  const remove = () => say(t.notOnList(item.name), act({ type: 'removeItem', item: item.id }))
  const button = 'grid size-12 shrink-0 place-items-center rounded-full text-soft'
  if (!sections.length || item.tickedAt !== undefined)
    return (
      <button type="button" aria-label={t.off(item.name)} onClick={remove} className={button}>
        <X aria-hidden className="size-4" strokeWidth={1.75} />
      </button>
    )
  return (
    <>
      <button type="button" aria-label={t.sectionOf(item.name)} onClick={() => setOpen(true)} className={button}>
        <Ellipsis aria-hidden className="size-5" strokeWidth={1.75} />
      </button>
      {open && (
        <Sheet title={item.name} onClose={() => setOpen(false)}>
          <Chips
            label={t.sectionOf(item.name)}
            value={sections.some((s) => s.id === item.sectionId) ? item.sectionId! : ''}
            options={[...sections.map((s) => ({ value: s.id, label: s.name })), { value: '', label: t.noSection }]}
            onChange={(section) => {
              act({ type: 'moveItem', item: item.id, section })
              setOpen(false)
            }}
          />
          <Button
            kind="quiet"
            onClick={() => {
              setOpen(false)
              remove()
            }}
          >
            {t.remove}
          </Button>
        </Sheet>
      )}
    </>
  )
}

/** Things under the name of their section. */
export function SectionOf({
  name,
  className = '',
  children,
}: {
  name?: string
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`flex flex-col gap-2 ${className}`}>
      {name && <h2 className="px-1 text-sm font-medium text-soft">{name}</h2>}
      <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">{children}</ul>
    </section>
  )
}
