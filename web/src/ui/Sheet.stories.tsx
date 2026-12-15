import type { Meta, StoryObj } from '@storybook/react-vite'
import { useState } from 'react'
import { Button, Chips, Sheet } from './controls'
import { TextField } from './fields'
import { SheetStatus } from './SheetStatus'

/**
 * Everything that is changed opens in a sheet: from the bottom on a phone, in the middle of a larger screen. It closes
 * with the cross, Escape or a tap outside, and changes are saved as they are made, or with the main button at the end.
 */
const meta = {
  title: 'Components/Sheet',
  component: Sheet,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Sheet>
export default meta
type Story = StoryObj<typeof meta>

function Open() {
  const [open, setOpen] = useState(true)
  const [when, setWhen] = useState('today')
  if (!open) return <Button onClick={() => setOpen(true)}>Open the sheet</Button>
  return (
    <Sheet title="New chore" onClose={() => setOpen(false)}>
      <TextField label="What" hint="Water the plants" />
      <Chips
        label="When"
        value={when}
        onChange={setWhen}
        options={[
          { value: 'today', label: 'Today' },
          { value: 'tomorrow', label: 'Tomorrow' },
        ]}
      />
      <Button kind="main" onClick={() => setOpen(false)}>
        Add
      </Button>
    </Sheet>
  )
}
export const AForm: Story = {
  name: 'A form',
  args: { title: '', onClose: () => {}, children: null },
  render: () => <Open />,
}

function Status() {
  const [line, setLine] = useState<{ text: string; undo?: () => void }>({ text: 'Bo comes first', undo: () => {} })
  return (
    <Sheet title="On the kitchen tablet" onClose={() => {}}>
      <p className="text-soft">Each move is saved at once.</p>
      <Button onClick={() => setLine({ text: 'Bo comes first', undo: () => {} })}>Move Bo up</Button>
      <SheetStatus line={line} onUndo={() => setLine({ text: '' })} />
    </Sheet>
  )
}
/** What just happened, with Undo, inside the sheet: the toast would be behind it. */
export const WithUndo: Story = {
  name: 'With Undo',
  args: AForm.args,
  render: () => <Status />,
}
