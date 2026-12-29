import { ArrowDown, ArrowUp, Ellipsis, LayoutList, Plus, X } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { getters, itemTaken } from '../household/lists'
import { mealtimes, sectionsOf } from '../household/sections'
import { itemKey } from '../household/shopping'
import type { List, ListItem, Person, Section } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, IconButton, Sheet } from '../ui/controls'
import { AddInput } from '../ui/AddInput'
import { FacePicker } from '../ui/Face'
import { TextField } from '../ui/fields'
import { SheetStatus } from '../ui/SheetStatus'
import { CardList, Section as Titled } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'

/** Above a list: how many are left, and the buttons that change the list. */
export const toolbar = '-mt-3 -mb-4 flex min-h-11 items-center justify-between'

/** Opens the sections of a list. An empty `list` is Shopping. */
export function SectionsButton({ list }: { list: string }) {
  const t = useMessages()
  const [open, setOpen] = useState(false)
  return (
    <>
      <IconButton icon={LayoutList} label={list ? t.sections : t.aisles} onClick={() => setOpen(true)} />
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
      <IconButton icon={ArrowUp} label={t.up(s.name)} disabled={i === 0} onClick={() => move(i, i - 1)} />
      <IconButton
        icon={ArrowDown}
        label={t.down(s.name)}
        disabled={i === sections.length - 1}
        onClick={() => move(i, i + 1)}
      />
      <IconButton
        icon={X}
        iconSize="s"
        label={t.removeSection(s.name)}
        onClick={() =>
          setLine({
            text: meals ? t.removed(s.name) : t.notOnList(s.name),
            undo: act({ type: 'removeSection', list, section: s.id }),
          })
        }
      />
    </li>
  )

  return (
    <Sheet title={title} onClose={onClose}>
      {sections.length > 0 && <CardList ordered>{sections.map(row)}</CardList>}
      <AddInput
        label={another}
        value={name}
        onChange={setName}
        onAdd={() => {
          if (!name.trim() || !free(name)) return
          act({ type: 'addSection', list, name })
          setName('')
        }}
      />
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
      <SheetStatus line={line} onUndo={() => setLine(undefined)} />
    </Sheet>
  )
}

/** The end of a row of a list: opens the thing. One that is ticked, or that a helper sees, is only taken off. */
export function ItemEnd({ item, list }: { item: ListItem; list: List }) {
  const t = useMessages()
  const say = useSay()
  const { act, helper, household, personId } = useSession()
  const [open, setOpen] = useState(false)
  if (item.tickedAt !== undefined || (helper && !list.sections.length))
    return (
      <IconButton
        icon={X}
        iconSize="s"
        label={t.off(item.name)}
        onClick={() => say(t.notOnList(item.name), act({ type: 'removeItem', item: item.id }))}
        className="mr-0.5"
      />
    )
  return (
    <>
      <IconButton
        icon={Ellipsis}
        label={helper ? t.sectionOf(item.name) : t.changeNamed(item.name)}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="mr-0.5"
      />
      {open && (
        <ItemSheet
          item={item}
          list={helper ? undefined : list}
          getters={helper ? [] : getters(household, personId, list)}
          sections={list.sections}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  )
}

/** Who gets a thing, says it, and takes it back. `person` is null for nobody. */
export function useClaim() {
  const t = useMessages()
  const say = useSay()
  const { act, person } = useSession()
  return (item: ListItem, to: string | null) => {
    const who = person(to)
    const undo = act({ type: 'claimItem', item: item.id, person: to, was: item.personId ?? null })
    if (undo) say(who ? `${item.name}: ${t.getsIt(who.name)}` : t.freed(item.name), undo)
  }
}

/** Who gets a thing, where it goes, its name when its `list` is given, and the way to take it off. */
export function ItemSheet({
  item,
  list,
  getters,
  sections,
  onClose,
}: {
  item: ListItem
  list?: List
  /** Who can get it. */
  getters: Person[]
  sections: Section[]
  onClose: () => void
}) {
  const t = useMessages()
  const say = useSay()
  const { act } = useSession()
  const claim = useClaim()
  const [name, setName] = useState(item.name)
  const given = name.trim().replace(/\s+/g, ' ')
  const taken = !!list && itemTaken(list, item.id, given)
  const ready = !!given && !taken
  const rename = () => {
    if (!list || !ready || given === item.name) return
    say(t.changed(given), act({ type: 'renameItem', item: item.id, name: given }))
  }
  return (
    <Sheet title={item.name} onClose={onClose}>
      {getters.length > 0 && (
        <FacePicker
          label={t.whoGets}
          people={getters}
          chosen={item.personId ?? null}
          anyone={t.anyone}
          onPick={(id) => {
            // What was typed is kept, too.
            rename()
            claim(item, id)
            onClose()
          }}
        />
      )}
      {list && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!ready) return
            rename()
            onClose()
          }}
          className="flex flex-col gap-3"
        >
          <TextField
            label={t.what}
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={taken ? t.errors.name_taken : undefined}
            enterKeyHint="done"
            autoComplete="off"
          />
          <Button kind="main" type="submit" disabled={!ready}>
            {t.save}
          </Button>
        </form>
      )}
      {sections.length > 0 && (
        <Chips
          label={t.sectionOf(item.name)}
          value={sections.some((s) => s.id === item.sectionId) ? item.sectionId! : ''}
          options={[...sections.map((s) => ({ value: s.id, label: s.name })), { value: '', label: t.noSection }]}
          onChange={(section) => {
            // What was typed is kept, too.
            rename()
            act({ type: 'moveItem', item: item.id, section })
            onClose()
          }}
        />
      )}
      <Button
        kind="quiet"
        onClick={() => {
          onClose()
          say(t.notOnList(item.name), act({ type: 'removeItem', item: item.id }))
        }}
      >
        {t.remove}
      </Button>
    </Sheet>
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
    <Titled title={name} className={className}>
      <CardList>{children}</CardList>
    </Titled>
  )
}
