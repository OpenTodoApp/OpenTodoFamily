import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { CheckField, TextArea, TextField } from './controls'
import { AddInput } from './AddInput'

/**
 * A field has its name above it, always in sight: a hint inside it is an example, not its name. A note under it says
 * what is not obvious; an error says what to do.
 */
const meta = {
  title: 'Components/Fields',
  component: TextField,
  args: { label: 'Name', hint: 'Bo' },
  decorators: [(Story) => <div className="flex max-w-md flex-col gap-5">{Story()}</div>],
} satisfies Meta<typeof TextField>
export default meta
type Story = StoryObj<typeof meta>

export const Text: Story = {}
export const WithANote: Story = {
  name: 'With a note',
  args: { label: 'Birthday', type: 'date', note: 'The day Bo was born. Family counts down to the next one.' },
}
export const WithAnError: Story = {
  name: 'With an error',
  args: { label: 'Setup code', defaultValue: '1234', error: 'This code is not the one in the log of the server.' },
}
export const Area: Story = {
  render: () => <TextArea label="Done means" hint="Dishes away, sink wiped" />,
}

function Check() {
  const [on, setOn] = useState(true)
  return <CheckField label="Stays on" hint="The screen does not go dark in the kitchen" on={on} set={setOn} />
}
export const Checkbox: Story = { render: () => <Check /> }

function Add({ floating }: { floating?: boolean }) {
  const [value, setValue] = useState(floating ? 'milk, 2 bread' : '')
  return (
    <AddInput
      label="What do we need?"
      value={value}
      onChange={setValue}
      onAdd={() => setValue('')}
      floating={floating}
    />
  )
}
/** Something to add to a list: the round Add appears once something is typed. */
export const AddToAList: Story = { name: 'Add to a list', render: () => <Add /> }
/** The same, floating over the bottom of a list, above the bar. */
export const AddFloating: Story = { name: 'Add, floating', render: () => <Add floating /> }
