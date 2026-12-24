import { describe, expect, it } from 'vitest'
import { samples } from '../demo/samples'
import { apply, type Action, type Doing } from './actions'
import { dayOf } from './days'
import { freeStars, mustWait, saysYes } from './stars'
import type { Household } from './types'

const now = Date.now()
const today = dayOf(new Date(now))
let n = 0
const act = (h: Household, doing: Doing, by: { me?: string; shared?: boolean } = {}) =>
  apply(h, { ...doing, id: `n${++n}` } as Action, { me: 'ari', now, ...by })
const all = (h: Household, ...doings: Doing[]) => doings.reduce((x, d) => act(x, d).household, h)
const home = () => all(samples.generations(today, 'en'), { type: 'setStars', on: true })
const chore = (h: Household) => h.chores.find((c) => !c.finished && c.day <= today && !c.turns)!

describe('stars that wait for a yes', () => {
  const waits = () => all(home(), { type: 'setStarsWait', waitFor: ['bo'] })
  const ticked = (h: Household, shared = true) =>
    act(h, { type: 'tick', chore: chore(h).id, day: chore(h).day, person: 'bo' }, { shared })

  it('wait on the shared screen and on their own device, not when someone who says yes ticks for them', () => {
    const h = waits()
    expect(mustWait(h, 'bo', 'ari', true)).toBe(true)
    expect(mustWait(h, 'bo', 'bo', false)).toBe(true)
    expect(mustWait(h, 'bo', 'ari', false)).toBe(false)
    expect(mustWait(h, 'ari', 'ari', true)).toBe(false)
    expect(saysYes(h, 'bo', false)).toBe(false)
  })

  it('count after a yes, and Undo of each step goes back', () => {
    const h = waits()
    const done = ticked(h)
    expect(done.household.stars!.week).toEqual({})
    expect(done.household.stars!.waiting).toHaveLength(1)
    expect(done.undo(done.household).stars!.waiting).toEqual([])
    const yes = act(done.household, { type: 'confirm', waiting: [done.household.stars!.waiting![0].id] })
    expect(yes.household.stars!.week).toEqual({ bo: 1 })
    expect(yes.household.stars!.waiting).toEqual([])
    expect(yes.undo(yes.household).stars!.waiting).toHaveLength(1)
    expect(yes.undo(yes.household).stars!.week).toEqual({ bo: 0 })
  })

  it('with "Not yet" the chore is to do again, for the same person', () => {
    const h = waits()
    const before = chore(h)
    const done = ticked(h).household
    const again = act(done, { type: 'notYet', item: done.stars!.waiting![0].id })
    const back = again.household.chores.find((c) => c.id === before.id)!
    expect(back.finished).toBeUndefined()
    expect(back.day).toBe(before.day)
    expect(back.standIn?.personId ?? back.holderId).toBe('bo')
    expect(again.household.stars!.waiting).toEqual([])
    expect(again.undo(again.household).stars!.waiting).toHaveLength(1)
  })

  it('count at once when nobody waits for a yes any more', () => {
    const done = ticked(waits()).household
    const none = act(done, { type: 'setStarsWait', waitFor: [] })
    expect(none.household.stars).toMatchObject({ week: { bo: 1 }, waiting: [], waitFor: [] })
  })
})

describe('rewards', () => {
  const shop = (): Household => {
    const h = all(home(), { type: 'setRewards', on: true }, { type: 'addReward', name: 'Pizza', stars: 5, icon: '' })
    return { ...h, rewards: { ...h.rewards!, left: { bo: 7 } } }
  }
  const pizza = (h: Household) => h.rewards!.list[0].id

  it('are asked for with stars that are there, and the stars are kept for them', () => {
    const h = shop()
    const asked = act(h, { type: 'askReward', reward: pizza(h), person: 'bo' })
    expect(asked.household.rewards!.asked).toMatchObject([{ name: 'Pizza', stars: 5, personId: 'bo' }])
    expect(asked.household.rewards!.left.bo).toBe(7)
    expect(freeStars(asked.household, 'bo')).toBe(2)
    // Not twice, and not without stars.
    for (const person of ['bo', 'luce'])
      expect(act(asked.household, { type: 'askReward', reward: pizza(h), person }).household).toBe(asked.household)
    expect(freeStars(asked.undo(asked.household), 'bo')).toBe(7)
  })

  it('are had with a yes, at the price of when they were asked, and Undo gives the stars back', () => {
    let h = shop()
    h = all(h, { type: 'askReward', reward: pizza(h), person: 'bo' })
    h = all(h, { type: 'changeReward', reward: pizza(h), name: 'Pizza', stars: 50, icon: '' })
    const yes = act(h, { type: 'answerReward', reward: h.rewards!.asked[0].id, on: true })
    expect(yes.household.rewards).toMatchObject({ asked: [], had: [{ name: 'Pizza', stars: 5 }], left: { bo: 2 } })
    expect(yes.undo(yes.household).rewards).toMatchObject({ asked: [{ stars: 5 }], had: [], left: { bo: 7 } })
    const no = act(h, { type: 'answerReward', reward: h.rewards!.asked[0].id, on: false }).household
    expect(no.rewards).toMatchObject({ asked: [], had: [], left: { bo: 7 } })
  })

  it('grow with a chore done, and stand from the cheapest on', () => {
    let h = shop()
    h = all(h, { type: 'addReward', name: 'Ice cream', stars: 2, icon: 'icecream' })
    expect(h.rewards!.list.map((r) => r.name)).toEqual(['Ice cream', 'Pizza'])
    h = all(h, { type: 'tick', chore: chore(h).id, day: chore(h).day, person: 'bo' })
    expect(h.rewards!.left.bo).toBe(8)
  })
})
