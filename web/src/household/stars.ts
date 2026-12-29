import { dayOf, mondayOf } from './days'
import { may } from './roles'
import type { Change, Chore, Completion, Household, Reward, Stars, WaitingStars } from './types'

// Stars that wait for a yes, and what they can be spent on (OpenSpec changes stars-wait-for-a-yes and rewards). The
// server has the same rules, in internal/household/confirm.go and rewards.go.

const nothing = (household: Household): Change => ({ household, undo: (h) => h })

/** Whether someone may say yes to others: on their own device, allowed to change chores, and not waiting for one. */
export const saysYes = (h: Household, me: string, shared: boolean) =>
  !shared && may(h, me, false, 'chores') && !h.stars?.waitFor?.includes(me)

/** Whether stars for a person wait when this device ticks. */
export const mustWait = (h: Household, personId: string | null, me: string, shared: boolean) =>
  !!personId && !!h.stars?.waitFor?.includes(personId) && !saysYes(h, me, shared)

/** Adds stars to a person's counts, or takes them back, for a day ticked at `at`. */
export function addStars(h: Household, personId: string | null, n: number, at: number, now = at): Household {
  if (!h.stars || !personId || !n) return h
  const [day, today] = [dayOf(new Date(at)), dayOf(new Date(now))]
  const add = (by: Record<string, number>, counts = true) =>
    counts ? { ...by, [personId]: (by[personId] ?? 0) + n } : by
  const { week, month, total } = h.stars
  const stars: Stars = {
    ...h.stars,
    week: add(week, day >= mondayOf(today)),
    month: add(month, day.slice(0, 7) === today.slice(0, 7)),
    total: add(total),
  }
  return { ...h, stars, rewards: h.rewards && { ...h.rewards, left: add(h.rewards.left) } }
}

/** The stars that can be taken back from a person: those left to spend, or all in a home without rewards. */
export const starsOf = (h: Household, personId: string) => (h.rewards?.left ?? h.stars?.total)?.[personId] ?? 0

/** Gives stars for something that was on no list, or takes some back when `stars` is below zero. */
export function giveStars(
  h: Household,
  id: string,
  { person: personId, stars, name }: { person: string; stars: number; name: string },
  now: number,
): Change {
  const title = name.trim().replace(/\s+/g, ' ')
  if (!h.stars || !stars || !title || starsOf(h, personId) < -stars) return nothing(h)
  // A count never goes below zero, and Undo gives back what was taken from it.
  const change = (x: Household, by: Partial<Record<'week' | 'month' | 'total' | 'left', number>>): Household => {
    const add = (all: Record<string, number>, n = 0) => ({ ...all, [personId]: (all[personId] ?? 0) + n })
    if (!x.stars) return x
    const { week, month, total } = x.stars
    return {
      ...x,
      stars: { ...x.stars, week: add(week, by.week), month: add(month, by.month), total: add(total, by.total) },
      rewards: x.rewards && { ...x.rewards, left: add(x.rewards.left, by.left) },
    }
  }
  const { week, month, total } = h.stars
  const by = (all: Record<string, number> = {}, sign = 1) => sign * Math.max(-(all[personId] ?? 0), stars)
  const each = (sign: number) => ({ week: by(week, sign), month: by(month, sign), total: by(total, sign), left: by(h.rewards?.left, sign) }) // prettier-ignore
  const given = change(h, each(1))
  const back = (x: Household) => change(x, each(-1))
  if (stars > 0) {
    const done: Completion = { choreId: id, title, day: dayOf(new Date(now)), personId, at: now }
    return {
      household: { ...given, completions: [...h.completions, done] },
      undo: (x) => ({ ...back(x), completions: x.completions.filter((c) => c !== done) }),
    }
  }
  const taken = { id, title, personId, at: now, stars: -stars }
  const put = (x: Household, all: Stars['taken']) => (x.stars ? { ...x, stars: { ...x.stars, taken: all } } : x)
  return {
    household: put(given, [taken, ...(h.stars.taken ?? [])]),
    undo: (x) =>
      put(
        back(x),
        x.stars?.taken?.filter((s) => s !== taken),
      ),
  }
}

const waitingOf = (h: Household, waiting: WaitingStars[]): Household => ({ ...h, stars: { ...h.stars!, waiting } })

/** Notes the stars of a tick: at once, or among those that wait. */
export function earn(h: Household, chore: Chore, done: Completion, id: string, waits: boolean): Change {
  const { personId, at, day } = done
  const stars = chore.stars || 1
  if (!h.stars || !personId) return nothing(h)
  if (!waits) return { household: addStars(h, personId, stars, at), undo: (now) => addStars(now, personId, -stars, at) }
  const one = { id, choreId: chore.id, title: chore.title, day, personId, at, stars }
  return {
    household: waitingOf(h, [...(h.stars.waiting ?? []), one]),
    undo: (now) =>
      now.stars
        ? waitingOf(
            now,
            (now.stars.waiting ?? []).filter((w) => w.id !== id),
          )
        : now,
  }
}

/** Says yes to days that wait. */
export function confirm(h: Household, ids: string[], now: number): Change {
  const all = h.stars?.waiting ?? []
  const yes = all.filter((w) => ids.includes(w.id))
  if (!yes.length) return nothing(h)
  const give = (x: Household, sign: number) =>
    yes.reduce((y, w) => addStars(y, w.personId, sign * w.stars, w.at, now), x)
  return {
    household: give(
      waitingOf(
        h,
        all.filter((w) => !yes.includes(w)),
      ),
      1,
    ),
    undo: (x) => (x.stars ? give(waitingOf(x, [...yes, ...(x.stars.waiting ?? [])]), -1) : x),
  }
}

/** "Not yet": to do again, for the same person, unless it was done again since. */
export function notYet(h: Household, id: string, today = ''): Change {
  const w = h.stars?.waiting?.find((x) => x.id === id)
  if (!w) return nothing(h)
  const before = h.chores.find((c) => c.id === w.choreId)
  const since =
    h.completions.some((c) => c.choreId === w.choreId && c.day > w.day) || (before?.missedOver && w.day < today)
  const theirs = before?.turns?.includes(w.personId) || before?.holderId === w.personId || !before?.repeat
  const { standIn: _, finished: __, ...rest } = before ?? ({} as Chore)
  const again: Chore | undefined =
    before && !since
      ? {
          ...rest,
          day: w.day,
          ...(theirs ? { holderId: w.personId } : { standIn: { personId: w.personId } }),
        }
      : undefined
  const put = (x: Household, from?: Chore, to?: Chore) =>
    from && to ? { ...x, chores: x.chores.map((c) => (c === from ? to : c)) } : x
  const gone = h.completions.filter((c) => c.choreId === w.choreId && c.at === w.at)
  return {
    household: put(
      {
        ...waitingOf(
          h,
          h.stars!.waiting!.filter((x) => x !== w),
        ),
        completions: h.completions.filter((c) => !gone.includes(c)),
      },
      before,
      again,
    ),
    undo: (now) =>
      now.stars
        ? put(
            {
              ...waitingOf(now, [w, ...(now.stars.waiting ?? [])]),
              completions: [...now.completions, ...gone],
            },
            again,
            before,
          )
        : now,
  }
}

/** Says whose stars wait. Whoever is no longer among them gets those that waited. */
export function setStarsWait(h: Household, people: string[], now: number): Change {
  if (!h.stars) return nothing(h)
  const was = h.stars.waitFor
  const freed = (h.stars.waiting ?? []).filter((w) => !people.includes(w.personId)).map((w) => w.id)
  const given = confirm(h, freed, now)
  const put = (x: Household, waitFor?: string[]) => (x.stars ? { ...x, stars: { ...x.stars, waitFor } } : x)
  return { household: put(given.household, people), undo: (x) => put(given.undo(x), was) }
}

/** The stars a person has that no wish of theirs needs. */
export const freeStars = (h: Household, personId: string) =>
  (h.rewards?.left[personId] ?? 0) -
  (h.rewards?.asked ?? []).reduce((n, w) => (w.personId === personId ? n + w.stars : n), 0)

export interface RewardInput {
  name: string
  stars: number
  icon: string
}

type Kept = NonNullable<Household['rewards']>

const withRewards = (h: Household, change: (r: Kept) => Kept): Household =>
  h.rewards ? { ...h, rewards: change(h.rewards) } : h

const cheapestFirst = (list: Reward[]) => list.toSorted((a, b) => a.stars - b.stars)

const rewardOf = (id: string, { name, stars, icon }: RewardInput): Reward => ({
  id,
  name: name.trim().replace(/\s+/g, ' '),
  stars,
  ...(icon && { icon }),
})

/** In a home kept in the browser, turned off and on again starts from zero; the server remembers. */
export function setRewards(h: Household, on: boolean): Change {
  const was = h.rewards
  const none: Kept = { list: [], asked: [], had: [], left: {} }
  return {
    household: { ...h, rewards: on && h.stars ? (was ?? none) : undefined },
    undo: (now) => ({ ...now, rewards: was }),
  }
}

/** Puts one in the list, in place of the one with its id. */
export function putReward(h: Household, id: string, input: RewardInput): Change {
  const next = rewardOf(id, input)
  if (!h.rewards || !next.name) return nothing(h)
  const was = h.rewards.list.find((r) => r.id === id)
  const without = (r: Kept) => r.list.filter((x) => x.id !== id)
  return {
    household: withRewards(h, (r) => ({ ...r, list: cheapestFirst([...without(r), next]) })),
    undo: (now) => withRewards(now, (r) => ({ ...r, list: cheapestFirst([...without(r), ...(was ? [was] : [])]) })),
  }
}

export function removeReward(h: Household, id: string): Change {
  const was = h.rewards?.list.find((r) => r.id === id)
  if (!was) return nothing(h)
  return {
    household: withRewards(h, (r) => ({ ...r, list: r.list.filter((x) => x !== was) })),
    undo: (now) => withRewards(now, (r) => ({ ...r, list: cheapestFirst([...r.list, was]) })),
  }
}

const dropWish = (h: Household, id: string) =>
  withRewards(h, (r) => ({ ...r, asked: r.asked.filter((w) => w.id !== id) }))

export function askReward(h: Household, id: string, rewardId: string, personId: string): Change {
  const reward = h.rewards?.list.find((r) => r.id === rewardId)
  if (!reward || freeStars(h, personId) < reward.stars) return nothing(h)
  return {
    household: withRewards(h, (r) => ({ ...r, asked: [...r.asked, { ...reward, id, personId }] })),
    undo: (now) => dropWish(now, id),
  }
}

/** Takes a wish away: whoever asked changed their mind, or the answer is "not now". */
export function dropReward(h: Household, id: string): Change {
  const wish = h.rewards?.asked.find((w) => w.id === id)
  if (!wish) return nothing(h)
  return {
    household: dropWish(h, id),
    undo: (now) => withRewards(now, (r) => ({ ...r, asked: [...r.asked, wish] })),
  }
}

/** "Yes": the wish is had, and its stars are spent. */
export function grantReward(h: Household, id: string, at: number): Change {
  const wish = h.rewards?.asked.find((w) => w.id === id)
  if (!wish || (h.rewards!.left[wish.personId] ?? 0) < wish.stars) return nothing(h)
  const pay = (r: Kept, n: number) => ({ ...r.left, [wish.personId]: (r.left[wish.personId] ?? 0) + n })
  return {
    household: withRewards(dropWish(h, id), (r) => ({
      ...r,
      had: [{ ...wish, at }, ...r.had],
      left: pay(r, -wish.stars),
    })),
    undo: (now) =>
      withRewards(now, (r) => ({
        ...r,
        had: r.had.filter((w) => w.id !== id),
        asked: [...r.asked, wish],
        left: pay(r, wish.stars),
      })),
  }
}
