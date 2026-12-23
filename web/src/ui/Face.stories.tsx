import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import type { Person } from '../household/types'
import { Face, FacePicker } from './Face'

const people: Person[] = [
  { id: 'ari', name: 'Ari', icon: 'cat', hue: 'orange', account: true },
  { id: 'sam', name: 'Sam', icon: 'leaf', hue: 'green', account: true },
  { id: 'bo', name: 'Bo', icon: 'turtle', hue: 'teal', account: false },
  { id: 'luce', name: 'Luce', icon: 'star', hue: 'yellow', account: false },
  { id: 'noor', name: 'Noor', icon: '', hue: 'violet', account: true },
]

/**
 * A person: their photo, or a drawing they chose in their colour, or the first letter of their name. A screen reader
 * says the name; beside a written name, the face is `hidden`.
 */
const meta = {
  title: 'Components/Face',
  component: Face,
  args: { person: people[0], size: 'l' },
  argTypes: { size: { control: 'inline-radio', options: ['s', 'm', 'l', 'xl', 'xxl'] } },
} satisfies Meta<typeof Face>
export default meta
type Story = StoryObj<typeof meta>

export const One: Story = {}

/** 32 in a row, 44 to choose, 56 in Home, 80 in One at a time, 160 at its end. */
export const Sizes: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-3">
      {(['s', 'm', 'l', 'xl', 'xxl'] as const).map((size) => (
        <Face key={size} person={people[2]} size={size} />
      ))}
    </div>
  ),
}

/** Each in their colour; with no drawing, the first letter. */
export const Everyone: Story = {
  render: () => (
    <div className="flex flex-wrap gap-2">
      {people.map((p) => (
        <Face key={p.id} person={p} size="m" />
      ))}
    </div>
  ),
}

/** On Today: awake, happy once their part is done, asleep at night. A thing, a photo and a letter have no moods. */
export const Moods: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      {(['awake', 'happy', 'asleep'] as const).flatMap((mood) =>
        people.slice(0, 4).map((p) => <Face key={`${mood} ${p.id}`} person={p} size="l" mood={mood} />),
      )}
    </div>
  ),
}

function Pick({ anyone }: { anyone?: boolean }) {
  const [chosen, setChosen] = useState<string | null>(anyone ? null : 'bo')
  return (
    <FacePicker label="Who" people={people} chosen={chosen} onPick={setChosen} anyone={anyone ? 'Anyone' : undefined} />
  )
}
/** Choosing a person: their faces with their names. A chore can also be anyone's, which comes first. */
export const Picker: Story = { render: () => <Pick anyone /> }
export const PickerOfOne: Story = { name: 'Picker, one chosen', render: () => <Pick /> }
