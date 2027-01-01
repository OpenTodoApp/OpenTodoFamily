import { Lock, Pencil, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { inbox } from '../household/lists'
import { grouped } from '../household/sections'
import { splitLine } from '../household/shopping'
import type { List } from '../household/types'
import { useMessages } from '../i18n'
import { Button, chip, IconButton } from '../ui/controls'
import { Empty, Section, SectionAction } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useOneTap } from '../ui/useOneTap'
import { useSession } from './context'
import { AddField, ItemRow } from './items'
import { ListSheet } from './ListSheet'
import { ItemEnd, SectionOf, SectionsButton, toolbar } from './sections'
import { Shopping } from './Shopping'
import { useScreenOn } from './useScreenOn'

const place = `${chip} max-w-56 shrink-0`

/** Shopping first, then the lists that this person sees. `at` is the one in the address. */
export function Lists({ at }: { at?: string }) {
  const t = useMessages()
  const { lists, personId, shared, helper, store } = useSession()
  useScreenOn()
  const [adding, setAdding] = useState(false)
  const id = at && store.idNow(at)
  const list = lists.find((l) => l.id === id)
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    // Once the server has named a new list, the address should outlive this page.
    if (id && id !== at) history.replaceState(null, '', `#/lists/${id}`)
  }, [id, at])
  useEffect(() => {
    nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' })
  }, [list?.id])

  // By its address, which stays when the server names a new list: what is being typed there stays too.
  return (
    <>
      <nav
        ref={nav}
        aria-label={t.lists}
        className="relative -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] [mask-image:linear-gradient(to_right,#000_calc(100%-2.5rem),transparent)]"
      >
        <a href="#/lists" aria-current={list ? undefined : 'page'} className={place}>
          {t.shopping}
        </a>
        {lists.map((l) => {
          const mine = l.by === personId && !l.everyone && l.with?.length === 0
          return (
            <a key={l.id} href={`#/lists/${l.id}`} aria-current={l === list ? 'page' : undefined} className={place}>
              {mine && <Lock role="img" aria-label={t.onlyYouSee} className="size-4 shrink-0" strokeWidth={1.75} />}
              <span className="truncate">{l.name}</span>
            </a>
          )
        })}
        {!shared && !helper && (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-3 text-link"
          >
            <Plus aria-hidden className="size-4" strokeWidth={2} />
            {t.newList}
          </button>
        )}
      </nav>
      {list ? <OneList key={at} list={list} /> : <Shopping />}
      {adding && <ListSheet onClose={() => setAdding(false)} />}
    </>
  )
}

function OneList({ list }: { list: List }) {
  const t = useMessages()
  const say = useSay()
  const { act, personId, shared, helper } = useSession()
  const oneTap = useOneTap()
  const [changing, setChanging] = useState(false)
  // What came from elsewhere: nothing is added to it here, and nothing in it is for a next time.
  const own = list.id === inbox
  const open = list.items.filter((i) => i.tickedAt === undefined)
  const ticked = list.items.filter((i) => i.tickedAt !== undefined)
  // As long as on Shopping. What is ticked while the list is open stays in sight.
  const [since] = useState(() => Date.now() - 48 * 3_600_000)
  const [all, setAll] = useState(false)
  const shown = all ? ticked : ticked.filter((i) => i.tickedAt! > since)

  /** Everything that was ticked is to do once more. The server takes a hundred things at a time. */
  const again = () => {
    const names = ticked.map((i) => ({ name: i.name }))
    const undos: ReturnType<typeof act>[] = []
    for (let from = 0; from < names.length; from += 100)
      undos.push(act({ type: 'addToList', list: list.id, entries: names.slice(from, from + 100) }))
    say(t.allAgain(list.name), () => undos.forEach((undo) => undo?.()))
  }
  const row = (i: List['items'][number]) => (
    <ItemRow
      key={i.id}
      name={i.name}
      tickedAt={i.tickedAt}
      who={i.personId}
      oneTap={oneTap}
      onTick={(on) => say(on ? t.ticked(i.name) : t.back(i.name), act({ type: 'tickItem', item: i.id, on }))}
    >
      <ItemEnd item={i} list={list} />
    </ItemRow>
  )

  return (
    <>
      <div className="flex flex-col gap-6">
        {!own && (
          <AddField
            label={t.listField}
            onAdd={(line) => {
              const entries = splitLine(line).map((name) => ({ name }))
              if (!entries.length) return false
              say(t.onList(entries.map((i) => i.name)), act({ type: 'addToList', list: list.id, entries }))
              return true
            }}
          />
        )}
        <div className={toolbar}>
          <p className="px-1 text-soft">{open.length > 0 && t.left(open.length)}</p>
          <div className="flex">
            {!helper && !own && <SectionsButton list={list.id} />}
            {list.by === personId && !shared && !own && (
              <IconButton
                icon={Pencil}
                label={t.changeList(list.name)}
                aria-haspopup="dialog"
                onClick={() => setChanging(true)}
              />
            )}
          </div>
        </div>
        {open.length === 0 && (
          <Empty action={ticked.length > 0 && !own && <Button onClick={again}>{t.useAgain}</Button>}>
            {ticked.length ? t.listDone : t.listEmpty}
          </Empty>
        )}
        {grouped(list.sections, open).map(({ section, items }) => (
          <SectionOf key={section?.id ?? ''} name={section?.name ?? (list.sections.length ? t.noSection : undefined)}>
            {items.map(row)}
          </SectionOf>
        ))}
        {ticked.length > 0 && (
          <Section
            title={t.listTicked}
            action={open.length > 0 && !own && <SectionAction onClick={again}>{t.useAgain}</SectionAction>}
          >
            <ul>{shown.map(row)}</ul>
            {shown.length < ticked.length && (
              <SectionAction onClick={() => setAll(true)} className="my-0 -ml-2 self-start">
                {t.showAll(ticked.length)}
              </SectionAction>
            )}
          </Section>
        )}
      </div>
      {changing && <ListSheet list={list} onClose={() => setChanging(false)} />}
    </>
  )
}
