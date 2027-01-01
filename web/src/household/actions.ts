import { answerArea, changeArea, hold, offerArea, passArea, removeArea, takeBackArea } from './areas'
import { addAppointment, changeAppointment, removeAppointment, type AppointmentInput } from './appointments'
import type { BagInput } from './bags'
import { changeCalendar, removeCalendar, type CalendarInput } from './calendars'
import { addDate, changeDate, removeDate, type DateInput } from './dates'
import { dayOf } from './days'
import { setWeekly } from './weekly'
import { setAway } from './turns'
import { addChore, changeChore, giveBack, removeChore, take, tick, tickStep, type ChoreInput } from './chores'
import {
  addRecipe,
  changeRecipe,
  removeMeal,
  removeRecipe,
  setMeal,
  setMeals,
  type MealChange,
  type RecipeInput,
} from './meals'
import {
  addList,
  addToList,
  claimItem,
  removeItem,
  removeList,
  renameItem,
  renameList,
  shareList,
  tickListItem,
} from './lists'
import { addPerson, admit, changePerson, orderPeople, removePerson, type PersonInput } from './people'
import { setRides, type RideInput } from './rides'
import { addRooms, type Room } from './rooms'
import { setHolidays, setSchoolDays } from './holidays'
import { setHomes, setStay } from './homes'
import { setLook, type LookInput } from './home'
import { addRole, changeRole, giveRole, removeRole, type RoleInput } from './roles'
import { addSection, moveItem, orderSections, removeSection, renameSection } from './sections'
import { addShopping, emptyCart, tickItem, type Entry, type Placed } from './shopping'
import {
  askReward,
  confirm,
  dropReward,
  grantReward,
  mustWait,
  notYet,
  putReward,
  removeReward,
  setRewards,
  giveStars,
  setStarsWait,
  type RewardInput,
} from './stars'
import type { Away, Change, Day, Homes, Household, Seers, Stay, Which } from './types'

/** Everything a person can do. The server reads the same shape, in internal/server/household.go. */
type Doing =
  | { type: 'take' | 'giveBack'; chore: string; person: string }
  /** `person` is null when nobody says who did it. */
  | { type: 'tick'; chore: string; day: Day; person: string | null }
  /** `name` is the step's title. */
  | { type: 'tickStep'; chore: string; day: Day; name: string; on: boolean }
  | { type: 'addChore'; input: ChoreInput }
  | { type: 'changeChore'; chore: string; input: ChoreInput }
  | { type: 'removeChore'; chore: string }
  /** Who brings someone to an appointment, and back, and what they bring. */
  | { type: 'setRides'; event: string; rides: RideInput[]; bag?: BagInput }
  | { type: 'addRooms'; rooms: Room[] }
  /** An empty `home` is both of two homes; left out, it stays. */
  | { type: 'changeArea'; area: string; name: string; includes: string; home?: Which | '' }
  | { type: 'removeArea'; area: string; chores: boolean }
  | { type: 'takeBack'; area: string }
  | { type: 'hold' | 'answer'; area: string; person: string; on: boolean }
  | { type: 'pass'; area: string; person: string }
  /** "Thank you" to someone of the home; `id` keeps it once. */
  | { type: 'thank'; person: string }
  | { type: 'setWeekCard'; on: boolean }
  /** Each person's stars, for the whole home. */
  | { type: 'setStars'; on: boolean }
  /** What the home calls them; empty for the app's own word. */
  | { type: 'setStarsName'; name: string }
  /** Whose stars wait for someone's yes. */
  | { type: 'setStarsWait'; waitFor: string[] }
  /** Yes to days that wait, by their ids. */
  | { type: 'confirm'; waiting: string[] }
  /** One of them is to do again. */
  | { type: 'notYet'; item: string }
  | { type: 'setRewards'; on: boolean }
  | ({ type: 'addReward' } & RewardInput)
  | ({ type: 'changeReward'; reward: string } & RewardInput)
  | { type: 'removeReward'; reward: string }
  /** `person` asks with their stars, or takes back what they asked for. */
  | { type: 'askReward' | 'dropReward'; reward: string; person: string }
  /** `reward` is what someone asked for. */
  | { type: 'answerReward'; reward: string; on: boolean }
  /** When school is closed. */
  | { type: 'setHolidays'; holidays: Away[] }
  /** How many days the school counts, 0 when it goes by the week, and which one today is, or the next school day. */
  | { type: 'setSchoolDays'; count: number; number: number }
  /** For something that was on no list, or taken back when below zero; `name` says what for. */
  | { type: 'giveStars'; person: string; stars: number; name: string }
  /** Asks whoever holds an area to give it to me. */
  | { type: 'offer'; area: string }
  /** Puts a room in turns week by week, whose week it is first; fewer than two take it out of turns. */
  | { type: 'setWeekly'; area: string; order: string[] }
  | { type: 'addShopping'; entries: Placed[] }
  /** On Shopping or another list. */
  | { type: 'tickItem'; item: string; on: boolean }
  /** `person` gets it, or nobody; `was` is who had it on the screen. */
  | { type: 'claimItem'; item: string; person: string | null; was: string | null }
  | { type: 'removeItem'; item: string }
  /** On a list other than Shopping. */
  | { type: 'renameItem'; item: string; name: string }
  /** The server only makes a list for oneself this way: sharing one needs a password. */
  | ({ type: 'addList'; name: string } & Seers)
  | ({ type: 'shareList'; list: string } & Seers)
  | { type: 'renameList'; list: string; name: string }
  | { type: 'removeList'; list: string }
  | { type: 'addToList'; list: string; entries: Entry[] }
  /** An empty `section` is none. */
  | { type: 'emptyCart' }
  | { type: 'moveItem'; item: string; section: string }
  /** An empty `list` is Shopping. */
  | { type: 'addSection'; list: string; name: string }
  | { type: 'renameSection'; list: string; section: string; name: string }
  | { type: 'removeSection'; list: string; section: string }
  | { type: 'orderSections'; list: string; order: string[] }
  /** `person` cooks, or nobody has said yet. */
  | { type: 'setMeal'; day: Day; mealtime: string; dish: string; person: string | null }
  | { type: 'removeMeal'; day: Day; mealtime: string }
  | { type: 'setMeals'; meals: MealChange[] }
  | ({ type: 'addRecipe' } & RecipeInput)
  | ({ type: 'changeRecipe'; recipe: string } & RecipeInput)
  | { type: 'removeRecipe'; recipe: string }
  | ({ type: 'changeCalendar'; calendar: string } & CalendarInput)
  | { type: 'removeCalendar'; calendar: string }
  | ({ type: 'addDate' } & DateInput)
  | ({ type: 'changeDate'; date: string } & DateInput)
  | { type: 'removeDate'; date: string }
  | { type: 'addAppointment'; plan: AppointmentInput }
  | { type: 'changeAppointment'; appointment: string; plan: AppointmentInput }
  | { type: 'removeAppointment'; appointment: string }
  | ({ type: 'addPerson' } & PersonInput)
  | ({ type: 'changePerson'; person: string } & PersonInput)
  | { type: 'removePerson'; person: string }
  | ({ type: 'setLook' } & LookInput)
  /** Null when they are here. */
  | { type: 'setAway'; person: string; away: Away | null }
  /** Null to have one home again. */
  | { type: 'setHomes'; homes: Homes | null }
  | { type: 'setStay'; person: string; stay: Stay }
  | { type: 'orderPeople'; order: string[] }
  /** Only without a server, which may need a password for it. An empty `as` is nobody. */
  | { type: 'admit'; people: string[]; as: string }
  /** `person` gets the new role. */
  | ({ type: 'addRole'; person: string } & RoleInput)
  | ({ type: 'changeRole'; role: string } & RoleInput)
  | { type: 'removeRole'; role: string }
  /** An empty `role` is none. */
  | { type: 'giveRole'; person: string; role: string }

/** `id` is the app's own, so that an action can be sent again without happening twice. */
export type Action = Doing & { id: string }
export type { Doing }

export interface By {
  /** Who uses this device. */
  me: string
  now: number
  /** On a screen that the whole home shares, or with a helper's link: nobody says yes there. */
  shared?: boolean
}

export function apply(h: Household, a: Action, { me, now, shared = false }: By): Change {
  switch (a.type) {
    case 'take':
      return take(h, a.chore, a.person)
    case 'giveBack':
      return giveBack(h, a.chore, a.person)
    case 'tick':
      return tick(h, { choreId: a.chore, day: a.day, personId: a.person, now, id: a.id, waits: mustWait(h, a.person, me, shared) }) // prettier-ignore
    case 'tickStep':
      return tickStep(h, a.chore, a.day, a.name, a.on, dayOf(new Date(now)))
    case 'addChore':
      return addChore(h, a.id, a.input, dayOf(new Date(now)))
    case 'changeChore':
      return changeChore(h, a.chore, a.input, dayOf(new Date(now)))
    case 'removeChore':
      return removeChore(h, a.chore)
    case 'setRides':
      return setRides(h, a.id, a.event, a.rides, a.bag, dayOf(new Date(now)))
    case 'addRooms':
      return addRooms(h, a.id, a.rooms)
    case 'changeArea':
      return changeArea(h, a.area, a.name, a.includes, a.home, dayOf(new Date(now)))
    case 'removeArea':
      return removeArea(h, a.area, a.chores)
    case 'hold':
      return hold(h, a.area, a.person, a.on, dayOf(new Date(now)))
    case 'pass':
      return passArea(h, a.area, me, a.person)
    case 'thank': {
      if (a.person === me || h.thanks?.some((t) => t.id === a.id)) return { household: h, undo: (now) => now }
      const thanks = { id: a.id, from: me, at: now, to: a.person }
      return {
        household: { ...h, thanks: [...(h.thanks ?? []), thanks] },
        undo: (x) => ({ ...x, thanks: x.thanks?.filter((t) => t !== thanks) }),
      }
    }
    case 'setWeekCard': {
      const was = h.weekCardOff
      return { household: { ...h, weekCardOff: !a.on }, undo: (x) => ({ ...x, weekCardOff: was }) }
    }
    case 'setStars': {
      const was = h.stars
      const none = { week: {}, month: {}, total: {} }
      return { household: { ...h, stars: a.on ? (was ?? none) : undefined }, undo: (x) => ({ ...x, stars: was }) }
    }
    case 'setStarsName': {
      const was = h.stars?.name
      const put = (x: Household, name?: string) => (x.stars ? { ...x, stars: { ...x.stars, name } } : x)
      return { household: put(h, a.name.trim() || undefined), undo: (x) => put(x, was) }
    }
    case 'setStarsWait':
      return setStarsWait(h, a.waitFor, now)
    case 'confirm':
      return confirm(h, a.waiting, now)
    case 'notYet':
      return notYet(h, a.item, dayOf(new Date(now)))
    case 'setRewards':
      return setRewards(h, a.on)
    case 'addReward':
      return putReward(h, a.id, a)
    case 'changeReward':
      return putReward(h, a.reward, a)
    case 'removeReward':
      return removeReward(h, a.reward)
    case 'askReward':
      return askReward(h, a.id, a.reward, a.person)
    case 'dropReward':
      return dropReward(h, a.reward)
    case 'answerReward':
      return a.on ? grantReward(h, a.reward, now) : dropReward(h, a.reward)
    case 'setHolidays':
      return setHolidays(h, a.holidays, dayOf(new Date(now)))
    case 'setSchoolDays':
      return setSchoolDays(h, a.count, a.number, dayOf(new Date(now)))
    case 'giveStars':
      return giveStars(h, a.id, a, now)
    case 'offer':
      return offerArea(h, a.area, me)
    case 'takeBack':
      return takeBackArea(h, a.area, me)
    case 'answer':
      return answerArea(h, a.area, a.person, a.on, dayOf(new Date(now)))
    case 'setWeekly':
      return setWeekly(h, a.area, a.order, dayOf(new Date(now)))
    case 'addShopping':
      return addShopping(h, a.id, a.entries)
    case 'tickItem':
      return h.shopping.some((i) => i.id === a.item)
        ? tickItem(h, a.item, a.on, now)
        : tickListItem(h, a.item, a.on, now)
    case 'claimItem':
      return claimItem(h, a.item, a.person, a.was)
    case 'renameItem':
      return renameItem(h, a.item, a.name)
    case 'removeItem':
      return removeItem(h, a.item)
    case 'addList':
      return addList(h, a.id, a.name, { with: a.with, everyone: a.everyone }, me)
    case 'shareList':
      return shareList(h, a.list, { with: a.with, everyone: a.everyone })
    case 'renameList':
      return renameList(h, a.list, a.name)
    case 'removeList':
      return removeList(h, a.list)
    case 'addToList':
      return addToList(h, a.id, a.list, a.entries)
    case 'emptyCart':
      return emptyCart(h)
    case 'moveItem':
      return moveItem(h, a.item, a.section)
    case 'addSection':
      return addSection(h, a.id, a.list, a.name)
    case 'renameSection':
      return renameSection(h, a.list, a.section, a.name)
    case 'removeSection':
      return removeSection(h, a.list, a.section)
    case 'orderSections':
      return orderSections(h, a.list, a.order)
    case 'setMeal':
      return setMeal(h, { day: a.day, mealtimeId: a.mealtime, dish: a.dish, cookId: a.person })
    case 'removeMeal':
      return removeMeal(h, a.day, a.mealtime)
    case 'setMeals':
      return setMeals(h, a.meals)
    case 'addRecipe':
      return addRecipe(h, a.id, a)
    case 'changeRecipe':
      return changeRecipe(h, a.recipe, a)
    case 'removeRecipe':
      return removeRecipe(h, a.recipe)
    case 'changeCalendar':
      return changeCalendar(h, a.calendar, a)
    case 'removeCalendar':
      return removeCalendar(h, a.calendar)
    case 'addDate':
      return addDate(h, a.id, a)
    case 'changeDate':
      return changeDate(h, a.date, a)
    case 'removeDate':
      return removeDate(h, a.date)
    case 'addAppointment':
      return addAppointment(h, a.id, a.plan, dayOf(new Date(now)))
    case 'changeAppointment':
      return changeAppointment(h, a.id, a.appointment, a.plan, dayOf(new Date(now)))
    case 'removeAppointment':
      return removeAppointment(h, a.appointment)
    case 'addPerson':
      return addPerson(h, a.id, a)
    case 'changePerson':
      return changePerson(h, a.person, a)
    case 'orderPeople':
      return orderPeople(h, a.order)
    case 'setAway':
      return setAway(h, a.person, a.away, dayOf(new Date(now)))
    case 'setHomes':
      return setHomes(h, a.homes, dayOf(new Date(now)))
    case 'setStay':
      return setStay(h, a.person, a.stay, dayOf(new Date(now)))
    case 'removePerson':
      return removePerson(h, a.person)
    case 'setLook':
      return setLook(h, a)
    case 'admit':
      return admit(h, a.people, a.as)
    case 'addRole':
      return addRole(h, a.id, a, a.person)
    case 'changeRole':
      return changeRole(h, a.role, a)
    case 'removeRole':
      return removeRole(h, a.role)
    case 'giveRole':
      return giveRole(h, a.person, a.role)
  }
}
