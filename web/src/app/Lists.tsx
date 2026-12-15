import { Lock, Pencil, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { grouped } from '../household/sections'
import { splitLine } from '../household/shopping'
import type { List } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { useSay } from '../ui/Toast'
import { useOneTap } from '../ui/useOneTap'
import { useSession } from './context'
import { AddField, ItemRow } from './items'
import { ListSheet } from './ListSheet'
import { ItemEnd, SectionOf, SectionsButton } from './sections'
import { Shopping } from './Shopping'
import { useScreenOn } from './useScreenOn'

const chip =
  'flex min-h-11 max-w-56 shrink-0 items-center gap-2 rounded-xl border border-line bg-card px-4 aria-[current]:border-link aria-[current]:bg-tint'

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
        className="relative -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none]"
      >
        <a href="#/lists" aria-current={list ? undefined : 'page'} className={chip}>
          {t.shopping}
        </a>
        {lists.map((l) => {
          const mine = l.by === personId && !l.everyone && l.with?.length === 0
          return (
            <a key={l.id} href={`#/lists/${l.id}`} aria-current={l === list ? 'page' : undefined} className={chip}>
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
      oneTap={oneTap}
      onTick={(on) => say(on ? t.ticked(i.name) : t.back(i.name), act({ type: 'tickItem', item: i.id, on }))}
    >
      <ItemEnd item={i} sections={list.sections} />
    </ItemRow>
  )

  return (
    <>
      <div className="flex flex-col gap-6 pb-20">
        <div className="-mt-3 -mb-4 flex min-h-11 items-center justify-between">
          <p className="px-1 text-soft">{open.length > 0 && t.left(open.length)}</p>
          <div className="flex">
            {!helper && <SectionsButton list={list.id} />}
            {list.by === personId && !shared && (
              <button
                type="button"
                aria-label={t.changeList(list.name)}
                onClick={() => setChanging(true)}
                className="grid size-11 place-items-center rounded-full text-soft"
              >
                <Pencil aria-hidden className="size-5" strokeWidth={1.75} />
              </button>
            )}
          </div>
        </div>
        {open.length === 0 && (
          <div className="flex flex-col items-center gap-3 rounded-card bg-card p-6 text-center">
            <p className="text-soft">{ticked.length ? t.listDone : t.listEmpty}</p>
            {ticked.length > 0 && <Button onClick={again}>{t.useAgain}</Button>}
          </div>
        )}
        {grouped(list.sections, open).map(({ section, items }) => (
          <SectionOf key={section?.id ?? ''} name={section?.name ?? (list.sections.length ? t.noSection : undefined)}>
            {items.map(row)}
          </SectionOf>
        ))}
        {ticked.length > 0 && (
          <section className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3">
              <h2 className="px-1 text-sm font-medium text-soft">{t.listTicked}</h2>
              {open.length > 0 && (
                <Button kind="quiet" onClick={again} className="-mr-3 text-sm">
                  {t.useAgain}
                </Button>
              )}
            </div>
            <ul>{shown.map(row)}</ul>
            {shown.length < ticked.length && (
              <Button kind="quiet" onClick={() => setAll(true)} className="-ml-2 self-start text-sm">
                {t.showAll(ticked.length)}
              </Button>
            )}
          </section>
        )}
      </div>
      <AddField
        label={t.listField}
        onAdd={(line) => {
          const entries = splitLine(line).map((name) => ({ name }))
          if (!entries.length) return false
          say(t.onList(entries.map((i) => i.name)), act({ type: 'addToList', list: list.id, entries }))
          return true
        }}
      />
      {changing && <ListSheet list={list} onClose={() => setChanging(false)} />}
    </>
  )
}
