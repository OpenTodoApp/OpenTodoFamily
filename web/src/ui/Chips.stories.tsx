import type { Meta, StoryObj } from '@storybook/react-vite'
import { Lock } from 'lucide-react'
import { useState } from 'react'
import { chip, Chips } from './controls'
import { Segmented } from './Segmented'

/** One choice among a few, all in sight. More than six, and it is a list instead. */
const meta = { title: 'Components/Chips', component: Chips } satisfies Meta<typeof Chips>
export default meta
type Story = StoryObj<typeof meta>

function Choose({ options, first }: { options: string[]; first?: string }) {
  const [value, setValue] = useState(first)
  return <Chips label="When" value={value} options={options.map((o) => ({ value: o, label: o }))} onChange={setValue} />
}

export const Chosen: Story = {
  args: { label: '', options: [], value: undefined, onChange: () => {} },
  render: () => <Choose options={['Today', 'Tomorrow', 'Saturday']} first="Today" />,
}
export const NothingChosen: Story = {
  name: 'Nothing chosen yet',
  args: Chosen.args,
  render: () => <Choose options={['Me', 'The whole home']} />,
}

/** The same look, as links to places: the lists, one of them current. */
export const Places: Story = {
  args: Chosen.args,
  render: () => (
    <nav aria-label="Lists" className="flex gap-2 overflow-x-auto">
      <a href="#" aria-current="page" className={`${chip} shrink-0`}>
        Shopping
      </a>
      <a href="#" className={`${chip} shrink-0`}>
        <Lock role="img" aria-label="Only you see it" className="size-4 shrink-0" strokeWidth={1.75} />
        Present for Sam
      </a>
      <a href="#" className={`${chip} shrink-0`}>
        Bags for the trip
      </a>
    </nav>
  ),
}

/** Two views of one place, such as the week and the recipes. */
export const SegmentedViews: Story = {
  name: 'Segmented',
  args: Chosen.args,
  render: () => (
    <Segmented
      label="Meals"
      current="week"
      views={[
        { value: 'week', href: '#', text: 'Week' },
        { value: 'recipes', href: '#', text: 'Recipes' },
      ]}
    />
  ),
}
