import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { dayFor } from '../household/chores'
import type { Household } from '../household/types'
import { useMessages } from '../i18n'
import { withSession } from '../stories/session'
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
import WhoCan from './WhoCan'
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
  const { row, taker, around } = useChoreRows()
  return around(<WhoCan chores={dayFor(household, personId, today).anyones} now={afternoon} rows={{ row, taker }} />)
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
