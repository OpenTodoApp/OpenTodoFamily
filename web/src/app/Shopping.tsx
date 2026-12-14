import { ArrowDown, ArrowUp, ArrowUpDown, Ellipsis } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { itemKey, placed, shoppingView } from '../household/shopping'
import type { ShoppingItem } from '../household/types'
import { useMessages } from '../i18n'
import { Button, Chips, Sheet } from '../ui/controls'
import { useSay } from '../ui/Toast'
import { useOneTap } from '../ui/useOneTap'
import { useSession } from './context'
import { Gone } from './Gone'
import { AddField, ItemRow } from './items'

export function Shopping() {
  const t = useMessages()
  const say = useSay()
  const { act, household, shared } = useSession()
  const [moving, setMoving] = useState<string>()
  const [ordering, setOrdering] = useState(false)
  /** The names just added: an item gets another id when the server answers. */
  const [pointed, setPointed] = useState<string[]>([])
  const oneTap = useOneTap()
  const list = useRef<HTMLDivElement>(null)
  const gone = household.missing.includes('shopping')
  const view = shoppingView(household)
  const item = household.shopping.find((i) => i.id === moving)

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
  const move = (from: number, to: number) => {
    const order = household.aisles.map((a) => a.id)
    order.splice(to, 0, ...order.splice(from, 1))
    act({ type: 'orderAisles', order })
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
      onTick={(on) => say(on ? t.got(i.name) : t.back(i.name), act({ type: 'tickItem', item: i.id, on }))}
    >
      {i.tickedAt === undefined && (
        <button
          type="button"
          aria-label={t.aisleOf(i.name)}
          onClick={() => setMoving(i.id)}
          className="grid size-12 shrink-0 place-items-center rounded-full text-soft"
        >
          <Ellipsis aria-hidden className="size-5" strokeWidth={1.75} />
        </button>
      )}
    </ItemRow>
  )

  return (
    <>
      <div ref={list} className="flex flex-col gap-6 pb-20">
        {view.left > 0 && (
          <div className="-mt-3 -mb-4 flex items-center justify-between">
            <p className="px-1 text-soft">{t.left(view.left)}</p>
            <button
              type="button"
              aria-label={t.aisleOrder}
              onClick={() => setOrdering(true)}
              className="grid size-11 place-items-center rounded-full text-soft"
            >
              <ArrowUpDown aria-hidden className="size-5" strokeWidth={1.75} />
            </button>
          </div>
        )}
        <Gone list="shopping" />
        {view.left === 0 && !gone && (
          <p className="rounded-card bg-card p-6 text-center text-soft">{t.shoppingEmpty}</p>
        )}
        <div className={shared ? 'gap-6 sm:columns-2' : 'flex flex-col gap-6 lg:block lg:columns-2'}>
          {view.aisles.map(({ aisle, items }) => (
            <section
              key={aisle.id}
              className={`flex flex-col gap-2 ${shared ? 'mb-6 break-inside-avoid' : 'lg:mb-6 lg:break-inside-avoid'}`}
            >
              <h2 className="px-1 text-sm font-medium text-soft">{aisle.name}</h2>
              <ul className="divide-y divide-line overflow-hidden rounded-card bg-card">{items.map(row)}</ul>
            </section>
          ))}
        </div>
        {view.ticked.length > 0 && (
          <section className="flex flex-col gap-1">
            <h2 className="px-1 text-sm font-medium text-soft">{t.inTrolley}</h2>
            <ul>{view.ticked.map(row)}</ul>
          </section>
        )}
      </div>
      {!gone && <AddField label={t.shoppingField} onAdd={add} />}
      {item && (
        <Sheet title={t.aisleOf(item.name)} onClose={() => setMoving(undefined)}>
          <Chips
            label={t.aisleOf(item.name)}
            value={item.aisleId}
            options={household.aisles.map((a) => ({ value: a.id, label: a.name }))}
            onChange={(aisle) => {
              act({ type: 'moveItem', item: item.id, aisle })
              setMoving(undefined)
            }}
          />
          <Button
            kind="quiet"
            onClick={() => {
              say(t.notOnList(item.name), act({ type: 'removeItem', item: item.id }))
              setMoving(undefined)
            }}
          >
            {t.remove}
          </Button>
        </Sheet>
      )}
      {ordering && (
        <Sheet title={t.aisleOrder} onClose={() => setOrdering(false)}>
          <ol className="divide-y divide-line rounded-card bg-card">
            {household.aisles.map((a, i) => (
              <li key={a.id} className="flex min-h-12 items-center pl-4">
                <span className="flex-1">{a.name}</span>
                <button
                  type="button"
                  aria-label={t.up(a.name)}
                  disabled={i === 0}
                  onClick={() => move(i, i - 1)}
                  className="grid size-12 place-items-center text-soft disabled:opacity-30"
                >
                  <ArrowUp aria-hidden className="size-5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  aria-label={t.down(a.name)}
                  disabled={i === household.aisles.length - 1}
                  onClick={() => move(i, i + 1)}
                  className="grid size-12 place-items-center text-soft disabled:opacity-30"
                >
                  <ArrowDown aria-hidden className="size-5" strokeWidth={1.75} />
                </button>
              </li>
            ))}
          </ol>
        </Sheet>
      )}
    </>
  )
}
