import { useEffect, useRef, useState } from 'react'
import { itemKey, placed, shoppingView } from '../household/shopping'
import type { ShoppingItem } from '../household/types'
import { useMessages } from '../i18n'
import { useSay } from '../ui/Toast'
import { useOneTap } from '../ui/useOneTap'
import { useSession } from './context'
import { Gone } from './Gone'
import { AddField, ItemRow } from './items'
import { ItemEnd, SectionOf, SectionsButton } from './sections'

export function Shopping() {
  const t = useMessages()
  const say = useSay()
  const { act, household, shared, helper } = useSession()
  /** The names just added: an item gets another id when the server answers. */
  const [pointed, setPointed] = useState<string[]>([])
  const oneTap = useOneTap()
  const list = useRef<HTMLDivElement>(null)
  const gone = household.missing.includes('shopping')
  const view = shoppingView(household)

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
      onTick={(on) => say(on ? t.got(i.name) : t.back(i.name), act({ type: 'tickItem', item: i.id, on }))}
    >
      {i.tickedAt === undefined && <ItemEnd item={i} sections={household.aisles} />}
    </ItemRow>
  )

  return (
    <>
      <div ref={list} className="flex flex-col gap-6 pb-20">
        {!gone && (
          <div className="-mt-3 -mb-4 flex min-h-11 items-center justify-between">
            <p className="px-1 text-soft">{view.left > 0 && t.left(view.left)}</p>
            {!helper && <SectionsButton list="" />}
          </div>
        )}
        <Gone list="shopping" />
        {view.left === 0 && !gone && (
          <p className="rounded-card bg-card p-6 text-center text-soft">{t.shoppingEmpty}</p>
        )}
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
          <section className="flex flex-col gap-1">
            <h2 className="px-1 text-sm font-medium text-soft">{t.inTrolley}</h2>
            <ul>{view.ticked.map(row)}</ul>
          </section>
        )}
      </div>
      {!gone && <AddField label={t.shoppingField} onAdd={add} />}
    </>
  )
}
