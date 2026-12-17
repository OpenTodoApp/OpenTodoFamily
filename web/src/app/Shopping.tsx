import { useEffect, useRef, useState } from 'react'
import type { Intent, ShoppingSurface } from './surface'
import { itemKey, placed, shoppingView } from '../household/shopping'
import type { Hue, ShoppingItem } from '../household/types'
import { useMessages } from '../i18n'
import { useSay } from '../ui/Toast'
import { useOneTap } from '../ui/useOneTap'
import { useSession } from './context'
import { Gone } from './Gone'
import { AddField, ItemRow } from './items'
import { ItemEnd, SectionOf, SectionsButton, toolbar } from './sections'
import { Empty, Section } from '../ui/layout'

/** The colour each ready-made aisle has on the app's screen. */
const aisleHues: Record<string, Hue> = {
  produce: 'green',
  bakery: 'yellow',
  dairy: 'blue',
  meat: 'red',
  pantry: 'orange',
  frozen: 'cyan',
  drinks: 'teal',
  household: 'violet',
  personal: 'pink',
}

export function Shopping() {
  const t = useMessages()
  const sayHere = useSay()
  const { act, household, shared, helper, surface, lists, store } = useSession()
  /** The app shows Shopping itself until the person asks for the page's (`page`). */
  const [page, setPage] = useState(false)
  const [notice, setNotice] = useState<{ text: string; undo?: () => void; n: number }>()
  const say = (text: string, undo?: () => void) => {
    sayHere(text, undo)
    setNotice((was) => ({ text, undo, n: (was?.n ?? 0) + 1 }))
  }
  /** The names just added: an item gets another id when the server answers. */
  const [pointed, setPointed] = useState<string[]>([])
  const oneTap = useOneTap()
  const list = useRef<HTMLDivElement>(null)
  const gone = household.missing.includes('shopping')
  const view = shoppingView(household)
  const native = !!surface && !page && !gone

  useEffect(() => {
    if (!pointed.length) return
    list.current?.querySelector(`[data-item="${CSS.escape(pointed[0])}"]`)?.scrollIntoView({ block: 'nearest' })
    const timer = setTimeout(() => setPointed([]), 2000)
    return () => clearTimeout(timer)
  }, [pointed])

  const add = (line: string) => {
    const entries = placed(household, line)
    if (!entries.length) return false
    say(t.onList(entries.map((i) => i.name)), act({ type: 'addShopping', entries }))
    setPointed(entries.map((i) => itemKey(i.name)))
    return true
  }
  const row = (i: ShoppingItem) => (
    <ItemRow
      key={i.id}
      mark={itemKey(i.name)}
      name={i.name}
      detail={i.quantity}
      tickedAt={i.tickedAt}
      lit={pointed.includes(itemKey(i.name))}
      oneTap={oneTap}
      onTick={(on) => tick(i, on)}
    >
      {i.tickedAt === undefined && <ItemEnd item={i} sections={household.aisles} />}
    </ItemRow>
  )

  const tick = (i: ShoppingItem, on: boolean) =>
    say(on ? t.got(i.name) : t.back(i.name), act({ type: 'tickItem', item: i.id, on }))
  const shown: ShoppingSurface | null = native
    ? {
        title: t.shopping,
        left: view.left > 0 ? t.left(view.left) : '',
        home: household.name,
        faces: household.people.slice(0, 6).map((p) => ({ name: p.name, letter: [...p.name][0] ?? '', hue: p.hue })),
        sections: view.sections.map(({ section, items }) => ({
          name: section?.name ?? (household.aisles.length ? t.noSection : undefined),
          picture: section && aisleHues[section.key] ? { key: section.key, hue: aisleHues[section.key] } : undefined,
          items: items.map((i) => ({ id: i.id, name: i.name, detail: i.quantity })),
        })),
        ticked: view.ticked.map((i) => ({ id: i.id, name: i.name })),
        lists: lists.map((l) => ({ id: l.id, name: l.name })),
        notice: notice && { text: notice.text, undo: !!notice.undo, n: notice.n },
        words: {
          add: t.shoppingField,
          ticked: t.inTrolley,
          empty: t.shoppingEmpty,
          undo: t.undo,
          edit: t.aisles,
          shopping: t.shopping,
        },
      }
    : null
  const json = JSON.stringify(shown)
  useEffect(() => {
    surface?.shopping(JSON.parse(json) as ShoppingSurface | null)
  }, [surface, json])
  useEffect(
    () => () => {
      surface?.shopping(null)
    },
    [surface],
  )
  const latest = useRef({ household, add, tick, notice })
  useEffect(() => {
    latest.current = { household, add, tick, notice }
  })
  useEffect(
    () =>
      surface?.listen((intent: Intent) => {
        const now = latest.current
        if (intent.kind === 'tick') {
          // An item added a moment ago may have its server's id by now.
          const id = store.idNow(intent.id)
          const item = now.household.shopping.find((i) => i.id === id)
          if (item) now.tick(item, intent.on)
        } else if (intent.kind === 'add') now.add(intent.line)
        else if (intent.kind === 'undo') {
          now.notice?.undo?.()
          setNotice(undefined)
        } else if (intent.kind === 'open') location.hash = `#/lists/${encodeURIComponent(intent.list)}`
        else if (intent.kind === 'page') setPage(true)
      }),
    [surface, store],
  )

  return (
    <>
      <div ref={list} className="flex flex-col gap-6 pb-20">
        {!gone && (
          <div className={toolbar}>
            <p className="px-1 text-soft">{view.left > 0 && t.left(view.left)}</p>
            {!helper && <SectionsButton list="" />}
          </div>
        )}
        <Gone list="shopping" />
        {view.left === 0 && !gone && <Empty>{t.shoppingEmpty}</Empty>}
        <div className={shared ? 'gap-6 sm:columns-2' : 'flex flex-col gap-6 lg:block lg:columns-2'}>
          {view.sections.map(({ section, items }) => (
            <SectionOf
              key={section?.id ?? ''}
              name={section?.name ?? (household.aisles.length ? t.noSection : undefined)}
              className={shared ? 'mb-6 break-inside-avoid' : 'lg:mb-6 lg:break-inside-avoid'}
            >
              {items.map(row)}
            </SectionOf>
          ))}
        </div>
        {view.ticked.length > 0 && (
          <Section title={t.inTrolley}>
            <ul>{view.ticked.map(row)}</ul>
          </Section>
        )}
      </div>
      {!gone && <AddField label={t.shoppingField} onAdd={add} />}
    </>
  )
}
