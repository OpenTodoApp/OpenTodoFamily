import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { dayFor } from '../household/chores'
import type { Household } from '../household/types'
import { useMessages } from '../i18n'
import { withSession } from '../stories/session'
import { Button } from '../ui/controls'
import { CardList } from '../ui/layout'
import { useOneTap } from '../ui/useOneTap'
import { Group, useChoreRows } from './chores'
import { useSession } from './context'
import { DayCard } from './Day'
import { NearDates } from './Dates'
import { FirstChores } from './FirstChores'
import { Gone } from './Gone'
import { ItemRow } from './items'
import { AreaRequests } from './Requests'
import AddSheet from './AddSheet'
import { Tonight } from './Tonight'
import WhoCan from './WhoCan'
import WeekCard from './WeekCard'
import type { Week } from '../household/types'
import { FROZEN_ISO } from '../stories/clock'

/** Larger parts of screens, with a home of the demo behind them. What is changed here is gone when it is shown again. */
const meta = {
  title: 'Patterns',
  decorators: [(Story) => <div className="flex max-w-xl flex-col gap-6">{Story()}</div>, withSession],
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

function Chores() {
  const t = useMessages()
  const { household, personId, today } = useSession()
  const { row, face, taker, around } = useChoreRows()
  const day = dayFor(household, personId, today)
  return around(
    <>
      <Group title={t.mine}>{day.mine.map((c) => row(c))}</Group>
      <Group title={t.anyones}>{day.anyones.map((c) => row(c, taker(c)))}</Group>
      <Group title={t.others}>{day.others.map((c) => row(c, face(c)))}</Group>
    </>,
  )
}
/**
 * A chore: the tick on the left, its title and where it is, and at the end whose it is, or a way to take it. Tapping
 * the title opens it.
 */
export const ChoreRows: Story = { name: 'Chore rows', render: () => <Chores /> }

/** One o'clock of the frozen day: suggestions begin at midday. */
const afternoon = new Date(FROZEN_ISO.replace(/T.*/, 'T13:00:00')).getTime()

function Suggested() {
  const { household, personId, today } = useSession()
  const rows = useChoreRows()
  return rows.around(<WhoCan chores={dayFor(household, personId, today).anyones} now={afternoon} rows={rows} />)
}
/**
 * From midday, a chore nobody took is suggested to one person: whoever did fewest in two weeks. Only they see the
 * question, first in "Who can?"; the others, and the shared screen, see the list as before. Nobody sees a count.
 */
export const SuggestedChore: Story = {
  name: 'A chore suggested to me',
  parameters: { home: { sample: 'flatmates' } },
  render: () => <Suggested />,
}

function TheWeek() {
  const { household } = useSession()
  return household.load?.week ? <WeekCard week={household.load.week} /> : null
}
const weekOf = (week: Partial<Week>) => ({
  sample: 'generations' as const,
  change: (h: Household) => ({ ...h, load: { week: { ...h.load!.week!, ...week } } }),
})
/**
 * On Sunday evening and Monday, at the top of Today on each person's own phone: the week of the home as two shapes,
 * doing and thinking, in the colours of its people, without numbers or names written; one sentence about the home; a
 * way to take something on, and one to say thank you. Closed, it does not come back that week.
 */
export const TheWeekOneSided: Story = {
  name: 'The week: the thinking in one place',
  parameters: { home: { sample: 'generations' } },
  render: () => <TheWeek />,
}
export const TheWeekShared: Story = {
  name: 'The week: shared well',
  parameters: {
    home: weekOf({ doing: { toni: 6, ari: 5, noor: 5, kai: 4 }, thinking: { toni: 5, ari: 4, noor: 4, kai: 3 } }),
  },
  render: () => <TheWeek />,
}
export const TheWeekOther: Story = {
  name: 'The week: done by few, thought by many',
  parameters: { home: weekOf({ doing: { toni: 12, ari: 2 }, thinking: { toni: 5, ari: 4, noor: 3 } }) },
  render: () => <TheWeek />,
}

function Items() {
  const oneTap = useOneTap()
  const [ticked, setTicked] = useState<Record<string, number | undefined>>(() => ({ bread: Date.now() }))
  const things: [string, string?][] = [['apples', '1 kg'], ['carrots'], ['bread', '2']]
  return (
    <CardList>
      {things.map(([name, detail]) => (
        <ItemRow
          key={name}
          name={name}
          detail={detail}
          tickedAt={ticked[name]}
          oneTap={oneTap}
          onTick={(on) => setTicked({ ...ticked, [name]: on ? Date.now() : undefined })}
        />
      ))}
    </CardList>
  )
}
/** A thing on a list: tapping anywhere on it ticks it, and a ticked one is struck through. */
export const ItemRows: Story = { name: 'Item rows', render: () => <Items /> }

/** What the day has besides chores, folded into one line on a phone. */
export const TheDay: Story = { name: 'The day', render: () => <DayCard /> }

/** On the kitchen tablet, one line above the columns until it is opened. */
export const TheDayAsAStrip: Story = { name: 'The day, as a strip', render: () => <DayCard strip /> }

/** The next dates: soon ones without a heading, then the others under Dates. */
export const Dates: Story = {
  render: () => (
    <>
      <NearDates soon />
      <NearDates soon={false} />
    </>
  ),
}

/** Someone asked this person to look after a room. */
export const ARequest: Story = { name: 'A request', render: () => <AreaRequests /> }

const noChores = (h: Household): Household => ({ ...h, chores: [] })
/** A home with no chores yet starts with the usual ones, one tap each. */
export const FirstChoresOfAHome: Story = {
  name: 'First chores',
  parameters: { home: { change: noChores } },
  render: () => <FirstChores />,
}

const deleted = (h: Household): Household => ({ ...h, missing: ['shopping'] })
/** A list that was deleted in OpenTodo, where it would be. */
export const Deleted: Story = { parameters: { home: { change: deleted } }, render: () => <Gone list="shopping" /> }

function Anything() {
  const [open, setOpen] = useState(false)
  return (
    <div>
      <Button onClick={() => setOpen(true)}>Add something</Button>
      {open && <AddSheet onClose={() => setOpen(false)} />}
    </div>
  )
}
/** One field for anything: try "Dentist for Bo Thursday at 15:30" or "milk, eggs". It says what it understood before Add. */
export const AddAnything: Story = { name: 'Add something', render: () => <Anything /> }

function ThisEvening() {
  const { household } = useSession()
  return (
    <div className="@container">
      <Tonight mealtime={household.mealtimes.at(-1)!} onOpen={() => {}} />
    </div>
  )
}
/** The last meal of today, with who cooks, at the top of Meals. */
export const TonightPlanned: Story = { name: 'Tonight', render: () => <ThisEvening /> }
/** Nothing is planned: one of the home's own dishes, taken with one tap. */
export const TonightOpen: Story = {
  name: 'Tonight, an idea',
  parameters: {
    home: { change: (h: Household) => ({ ...h, meals: h.meals.filter((m) => m.day !== FROZEN_ISO.slice(0, 10)) }) },
  },
  render: () => <ThisEvening />,
}
