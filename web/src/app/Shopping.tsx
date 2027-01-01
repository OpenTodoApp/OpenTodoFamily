import { ChevronUp } from 'lucide-react'
import { useEffect, useRef, useState, useSyncExternalStore, type MouseEvent } from 'react'
import { foodOf } from '../household/drawn'
import type { Intent, ItemSurface, ShoppingSurface } from './surface'
import { getters } from '../household/lists'
import { itemKey, placed, shoppingView } from '../household/shopping'
import { toBuy } from '../household/toBuy'
import type { Hue, ShoppingItem } from '../household/types'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Drawing } from '../ui/Drawing'
import { useSaid, useSay } from '../ui/Toast'
import { useOneTap } from '../ui/useOneTap'
import { useSession } from './context'
import { faceOf } from './faceOf'
import { useMood } from './mood'
import { Gets } from './Gets'
import { Gone } from './Gone'
import { isEvening } from './LitHouse'
import { useNow } from './useDayline'
import { AddField } from './items'
import { ItemSheet, SectionsButton, toolbar, useClaim } from './sections'
import { Empty } from '../ui/layout'

export function Shopping() {
  const t = useMessages()
  const say = useSay()
  /** What was said last, which the app's screen shows with its Undo. */
  const notice = useSaid()
  const { act, household, helper, shared, surface, lists, store, person, personId } = useSession()
  const { picture, plain } = useSyncExternalStore(store.subscribe, store.get)
  const now = useNow()
  const me = person(personId)
  const mood = useMood()
  /** The app shows Shopping itself until the person asks for the page's (`page`). */
  const [page, setPage] = useState(false)
  /** The names just added: an item gets another id when the server answers. */
  const [pointed, setPointed] = useState<string[]>([])
  const oneTap = useOneTap()
  /** A tap opens a thing instead of taking it. */
  const [changing, setChanging] = useState(false)
  const [sheet, setSheet] = useState<string>()
  const gone = household.missing.includes('shopping')
  const view = shoppingView(household)
  const native = !!surface && !page && !gone

  useEffect(() => {
    if (!pointed.length) return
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
  const tick = (i: ShoppingItem, on: boolean) =>
    say(on ? t.got(i.name) : t.back(i.name), act({ type: 'tickItem', item: i.id, on }))
  const claim = useClaim()
  const able = helper ? [] : getters(household, personId)
  /** Holding a thing on the app's screen makes it mine, or nobody's again. */
  const hold = (i: ShoppingItem) => {
    if (!shared && able.some((p) => p.id === personId)) claim(i, i.personId === personId ? null : personId)
  }
  /** A thing as the app shows it. */
  const itemOf = (i: ShoppingItem): ItemSurface => {
    const food = foodOf(i.name)
    const who = person(i.personId)
    return {
      id: i.id,
      name: i.name,
      detail: i.quantity,
      drawing: food && `food-${food}`,
      ...(who && { face: faceOf(who, mood), whose: t.getsIt(who.name) }),
      ...(!shared && able.length && { claim: i.personId === personId ? t.notMe : t.iGet }),
    }
  }
  const shown: ShoppingSurface | null = native
    ? {
        title: t.shopping,
        left: view.left > 0 ? t.left(view.left) : '',
        home: household.name,
        faces: household.people.map((p) => faceOf(p, mood)),
        me: me && faceOf(me, mood),
        scene: picture || plain ? undefined : { evening: isEvening(now) },
        sections: view.sections.map(({ section, items }) => ({
          name: section?.name ?? (household.aisles.length ? t.noSection : undefined),
          aisle: section?.key,
          hue: hueOf(section?.key),
          items: items.map(itemOf),
        })),
        ticked: view.ticked.map(itemOf),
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
  const latest = useRef({ household, add, tick, hold, notice })
  useEffect(() => {
    latest.current = { household, add, tick, hold, notice }
  })
  useEffect(
    () =>
      surface?.listen((intent: Intent) => {
        const now = latest.current
        if (intent.kind === 'tick' || intent.kind === 'claim') {
          // An item added a moment ago may have its server's id by now.
          const id = store.idNow(intent.id)
          const item = now.household.shopping.find((i) => i.id === id)
          if (item && intent.kind === 'tick') now.tick(item, intent.on)
          else if (item && !item.tickedAt) now.hold(item)
        } else if (intent.kind === 'add') now.add(intent.line)
        else if (intent.kind === 'undo') {
          now.notice?.undo?.()
        } else if (intent.kind === 'open') location.hash = `#/lists/${encodeURIComponent(intent.list)}`
        else if (intent.kind === 'page') setPage(true)
      }),
    [surface, store],
  )

  const tile = (i: ShoppingItem, hue: Hue, aisle?: string) => (
    <Tile
      key={i.id}
      item={i}
      hue={hue}
      aisle={aisle}
      lit={pointed.includes(itemKey(i.name))}
      changing={changing}
      onTap={(e) => {
        if (changing) setSheet(i.id)
        else if (oneTap(e)) tick(i, true)
      }}
      onHold={helper ? undefined : () => setSheet(i.id)}
    />
  )
  const opened = household.shopping.find((i) => i.id === sheet)
  return (
    <>
      <div className="flex flex-col gap-6">
        {!gone && <AddField label={t.shoppingField} onAdd={add} offer={(line) => toBuy(household, t.lang, line)} />}
        {!gone && (
          <div className={toolbar}>
            <p className="px-1 text-soft">{view.left > 0 && t.left(view.left)}</p>
            {!helper && (view.left > 0 || changing) && (
              <div className="flex items-center">
                {changing && <SectionsButton list="" />}
                <Button kind="quiet" onClick={() => setChanging(!changing)} className="-mr-3">
                  {changing ? t.finished : t.change}
                </Button>
              </div>
            )}
            {!helper && !view.left && !changing && <SectionsButton list="" />}
          </div>
        )}
        <Gone list="shopping" />
        {view.left === 0 && !gone && (
          <Empty above={<Drawing name={view.ticked.length ? 'food-bag' : 'chore-shopping-cart'} className="size-28" />}>
            {t.shoppingEmpty}
          </Empty>
        )}
        {/* One tile after the other, in the order of the store: an aisle begins where its name is. */}
        <div className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-x-2 gap-y-1">
          {view.sections.map(({ section, items }) => {
            const name = section?.name ?? (household.aisles.length ? t.noSection : undefined)
            return (
              <section key={section?.id ?? ''} aria-label={name} className="contents">
                <ul className="contents">{items.map((i, n) => tile(i, hueOf(section?.key), n ? undefined : name))}</ul>
              </section>
            )
          })}
        </div>
        {view.ticked.length > 0 && (
          <Cart
            items={view.ticked}
            done={view.left === 0}
            onBack={(i, e) => oneTap(e) && tick(i, false)}
            onEmpty={helper ? undefined : () => say(t.cartEmptied, act({ type: 'emptyCart' }))}
          />
        )}
      </div>
      {opened && !opened.tickedAt && (
        <ItemSheet item={opened} getters={able} sections={household.aisles} onClose={() => setSheet(undefined)} />
      )}
    </>
  )
}

/** Each aisle has its colour, so that the store reads from afar. */
const aisleHues: Record<string, Hue> = {
  produce: 'green',
  bakery: 'orange',
  dairy: 'blue',
  meat: 'red',
  pantry: 'yellow',
  frozen: 'cyan',
  drinks: 'teal',
  household: 'violet',
  personal: 'pink',
}
const hueOf = (key = ''): Hue => (Object.hasOwn(aisleHues, key) ? aisleHues[key] : 'slate')

/** The drawing of a thing, or its first letter when nobody drew it. */
function Thing({ name, className }: { name: string; className: string }) {
  const food = foodOf(name)
  return food ? (
    <Drawing name={`food-${food}`} className={className} />
  ) : (
    <span aria-hidden className={`grid place-items-center rounded-full bg-card font-display font-bold ${className}`}>
      {[...name][0]?.toUpperCase()}
    </span>
  )
}

/** A thing to take: a tap puts it in the cart. */
function Tile({
  item,
  hue,
  aisle,
  lit,
  changing,
  onTap,
  onHold,
}: {
  item: ShoppingItem
  hue: Hue
  /** The aisle that begins here. */
  aisle?: string
  /** Just added. */
  lit: boolean
  /** A tap opens it instead. */
  changing: boolean
  onTap: (e: MouseEvent) => void
  /** Held for long, or the other button of a mouse: opens it at once. */
  onHold?: () => void
}) {
  const t = useMessages()
  return (
    <li data-item={itemKey(item.name)} className="row-span-2 grid grid-rows-subgrid">
      {aisle ? (
        <h2 className="self-end px-1 pt-2 text-sm leading-tight font-semibold text-pretty break-words hyphens-auto">
          {aisle}
        </h2>
      ) : (
        <span />
      )}
      <button
        type="button"
        {...(changing
          ? { 'aria-label': t.changeNamed(item.name), 'aria-haspopup': 'dialog' as const }
          : { role: 'checkbox', 'aria-checked': false })}
        onClick={onTap}
        onContextMenu={(e) => {
          if (!onHold) return
          e.preventDefault()
          onHold()
        }}
        className={`relative flex min-h-29 w-full flex-col items-center gap-1.5 rounded-3xl px-2 pt-3 pb-2.5 text-center leading-tight text-ink select-none [-webkit-touch-callout:none] active:scale-96 motion-safe:transition-transform ${lit ? 'outline-2 outline-link' : ''} ${changing ? 'border-2 border-dashed border-edge' : ''}`}
        style={{ background: `var(--${hue})` }}
      >
        <Thing name={item.name} className="size-14 text-2xl" />
        <span className="flex w-full min-w-0 flex-1 flex-col justify-center">
          <span className="block font-medium break-words hyphens-auto first-letter:uppercase">{item.name}</span>
          {item.quantity && <span className="block text-sm">{item.quantity}</span>}
        </span>
        <Gets id={item.personId} className="absolute top-1 right-1 rounded-full border-2 border-card" />
      </button>
    </li>
  )
}

const few = 4
/** What is in the cart stays in sight while the list scrolls; a tap puts a thing back. */
function Cart({
  items,
  done,
  onBack,
  onEmpty,
}: {
  items: ShoppingItem[]
  /** Nothing is left to take. */
  done: boolean
  onBack: (i: ShoppingItem, e: MouseEvent) => void
  onEmpty?: () => void
}) {
  const t = useMessages()
  const [open, setOpen] = useState(false)
  const all = open || items.length <= few
  const opens = items.length > few || (!!onEmpty && !done)
  return (
    <section
      data-cart
      aria-label={t.inTrolley}
      className="sticky bottom-[calc(5.5rem+env(safe-area-inset-bottom))] rounded-3xl bg-act p-3 text-on-act shadow-lg wide:bottom-4 barred:bottom-[calc(1rem+env(safe-area-inset-bottom))]"
    >
      <div className={open ? 'max-h-[50dvh] overflow-y-auto' : 'flex items-center gap-3'}>
        <button
          type="button"
          aria-expanded={opens ? open : undefined}
          disabled={!opens}
          onClick={() => setOpen(!open)}
          className="flex min-h-12 min-w-0 shrink-0 items-center gap-2 px-2 text-left"
        >
          <span className="font-display text-3xl leading-none font-bold">{items.length}</span>
          <span className="text-sm leading-tight">{t.inTrolley}</span>
          {opens && <ChevronUp aria-hidden className={`size-5 ${open ? 'rotate-180' : ''}`} strokeWidth={2} />}
        </button>
        <ul className={open ? 'flex flex-wrap gap-2 pt-2' : 'flex min-w-0 flex-1 justify-end gap-1'}>
          {(all ? items : items.slice(-few)).map((i) => (
            <li key={i.id} className="pops">
              <button
                type="button"
                role="checkbox"
                aria-checked
                title={i.name}
                onClick={(e) => (Date.now() - i.tickedAt! < 1000 ? undefined : onBack(i, e))}
                className={`flex min-h-12 items-center gap-2 rounded-2xl bg-card text-ink ${open ? 'py-1 pr-3 pl-2' : 'w-12 justify-center'}`}
              >
                <Thing name={i.name} className="size-9 shrink-0" />
                <span className={open ? 'break-words first-letter:uppercase' : 'sr-only'}>{i.name}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      {onEmpty && (open || done) && (
        <button type="button" onClick={onEmpty} className="mt-2 min-h-12 w-full rounded-2xl bg-card px-4 text-ink">
          {t.emptyCart}
        </button>
      )}
    </section>
  )
}
