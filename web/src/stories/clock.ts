// The workbench's clock. `.storybook/preview.tsx` freezes it before every story, so no story depends on the day it
// is shown on.

/** A Wednesday morning, local time. */
export const FROZEN_ISO = '2026-10-14T09:30:00'

const RealDate = Date
const at = new RealDate(FROZEN_ISO).getTime()

// `new Date()` and `Date.now()` give the frozen moment; `new Date(value)`, the statics and `instanceof Date` work as
// the real ones. Date.now does not advance: what is measured uses performance.now().
const Frozen: DateConstructor = new Proxy(RealDate, {
  construct: (target, args, newTarget) => Reflect.construct(target, args.length ? args : [at], newTarget),
  apply: () => new RealDate(at).toString(),
  get: (target, key, receiver) =>
    key === 'now'
      ? () => at
      : key === Symbol.hasInstance
        ? (x: unknown) => x instanceof RealDate
        : Reflect.get(target, key, receiver),
})

export function freezeDate() {
  globalThis.Date = Frozen
}
