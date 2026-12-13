import { ArrowDown, ArrowUp, ArrowUpDown, Check, Ellipsis, Plus } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { addShopping, moveAisle, moveItem, shoppingView, tapItem } from '../household/shopping'
import type { ShoppingItem } from '../household/types'
import { useMessages } from '../i18n'
import { Chips, Sheet } from '../ui/controls'
import { useSay } from '../ui/Toast'
import { useOneTap } from '../ui/useOneTap'
import { newId, useSession } from './context'

export function Shopping() {
  const t = useMessages()
  const say = useSay()
  const { store, household, shared } = useSession()
  const oneTap = useOneTap()
  const [line, setLine] = useState('')
  const [moving, setMoving] = useState<string>()
  const [ordering, setOrdering] = useState(false)
  const [pointed, setPointed] = useState<string[]>([])
  const list = useRef<HTMLDivElement>(null)
  const view = shoppingView(household)
  const item = household.shopping.find((i) => i.id === moving)

  useEffect(() => {
    if (!pointed.length) return
    list.current?.querySelector(`[data-item="${CSS.escape(pointed[0])}"]`)?.scrollIntoView({ block: 'nearest' })
    const timer = setTimeout(() => setPointed([]), 2000)
    return () => clearTimeout(timer)
  }, [pointed])

  const add = (e: React.FormEvent) => {
    e.preventDefault()
    let ids: string[] = []
    const undo = store.act((h) => {
      const added = addShopping(h, line, newId)
      ids = added.itemIds
      return added
    })
    if (!ids.length) return
    const names = store
      .get()
      .shopping.filter((i) => ids.includes(i.id))
      .map((i) => i.name)
    say(t.onList(names), undo)
    setPointed(ids)
    setLine('')
  }
  const tap = (i: ShoppingItem) => {
    const was = store.get()
    const undo = store.act((h) => tapItem(h, i.id, Date.now()))
    if (store.get() !== was) say(i.tickedAt === undefined ? t.got(i.name) : t.back(i.name), undo)
  }

  const row = (i: ShoppingItem) => {
    const ticked = i.tickedAt !== undefined
    return (
      <li
        key={i.id}
        data-item={i.id}
        className={`flex min-h-13 items-center ${pointed.includes(i.id) ? 'bg-well' : ''}`}
      >
        <button
          type="button"
          role="checkbox"
          aria-checked={ticked}
          onClick={(e) => oneTap(e) && tap(i)}
          className="flex min-h-13 min-w-0 flex-1 items-center gap-3 px-4 py-2 text-left"
        >
          <span
            aria-hidden
            className={`grid size-6 shrink-0 place-items-center rounded-full border-[1.5px] ${ticked ? 'border-soft bg-soft text-page' : 'border-edge text-transparent'}`}
          >
            <Check className="size-4" strokeWidth={2.5} />
          </span>
          <span className={`min-w-0 break-words ${ticked ? 'text-soft line-through' : ''}`}>{i.name}</span>
          {i.quantity && <span className="ml-auto shrink-0 pl-2 text-soft">{i.quantity}</span>}
        </button>
        {!ticked && (
          <button
            type="button"
            aria-label={t.aisleOf(i.name)}
            onClick={() => setMoving(i.id)}
            className="grid size-12 shrink-0 place-items-center rounded-full text-soft"
          >
            <Ellipsis aria-hidden className="size-5" strokeWidth={1.75} />
          </button>
        )}
      </li>
    )
  }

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
        {view.left === 0 && <p className="rounded-card bg-card p-6 text-center text-soft">{t.shoppingEmpty}</p>}
        <div className={shared ? 'gap-6 sm:columns-2' : 'flex flex-col gap-6'}>
          {view.aisles.map(({ aisle, items }) => (
            <section key={aisle.id} className={`flex flex-col gap-2 ${shared ? 'mb-6 break-inside-avoid' : ''}`}>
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
      <form
        onSubmit={add}
        className="fixed inset-x-0 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] px-4 py-2 in-data-shared:bottom-0 in-data-shared:left-28"
      >
        <div className="mx-auto flex max-w-2xl items-center rounded-full border border-line bg-card pr-1 shadow-lg focus-within:border-edge">
          <input
            aria-label={t.shoppingField}
            placeholder={t.shoppingField}
            value={line}
            onChange={(e) => setLine(e.target.value)}
            enterKeyHint="done"
            autoComplete="off"
            className="min-h-13 min-w-0 flex-1 rounded-full px-5 placeholder:text-soft"
          />
          {line.trim() && (
            <button
              type="submit"
              aria-label={t.add}
              className="grid size-11 place-items-center rounded-full bg-act text-on-act"
            >
              <Plus aria-hidden className="size-5" strokeWidth={2} />
            </button>
          )}
        </div>
      </form>
      {item && (
        <Sheet title={t.aisleOf(item.name)} onClose={() => setMoving(undefined)}>
          <Chips
            label={t.aisleOf(item.name)}
            value={item.aisleId}
            options={household.aisles.map((a) => ({ value: a.id, label: a.name }))}
            onChange={(aisle) => {
              store.act((h) => moveItem(h, item.id, aisle))
              setMoving(undefined)
            }}
          />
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
                  onClick={() => store.act((h) => moveAisle(h, a.id, -1))}
                  className="grid size-12 place-items-center text-soft disabled:opacity-30"
                >
                  <ArrowUp aria-hidden className="size-5" strokeWidth={1.75} />
                </button>
                <button
                  type="button"
                  aria-label={t.down(a.name)}
                  disabled={i === household.aisles.length - 1}
                  onClick={() => store.act((h) => moveAisle(h, a.id, 1))}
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
