import type { Meta, StoryObj } from '@storybook/react-vite'
import { ArrowLeft, Ellipsis, LayoutList, Pencil, Plus, ShoppingBasket, X } from 'lucide-react'
import { Button, IconButton } from './controls'

/**
 * A button says what it does in a few words. `main` is the one thing a screen or a sheet is for, and there is only one;
 * `plain` is any other; `quiet` reads as a link, for what is less often needed.
 */
const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'I will', kind: 'main' },
  argTypes: { kind: { control: 'inline-radio', options: ['main', 'plain', 'quiet'] } },
} satisfies Meta<typeof Button>
export default meta
type Story = StoryObj<typeof meta>

export const Main: Story = {}
export const Plain: Story = { args: { kind: 'plain', children: 'Not now' } }
export const Quiet: Story = { args: { kind: 'quiet', children: 'Use the recovery code' } }
export const Disabled: Story = { args: { disabled: true } }

/** The main action and its way out, side by side: the main one first. */
export const AChoice: Story = {
  name: 'A choice',
  render: () => (
    <div className="flex flex-wrap gap-2">
      <Button kind="main">I will</Button>
      <Button>Not now</Button>
    </div>
  ),
}

/** An icon before the words, when it helps to find the button again. */
export const WithAnIcon: Story = {
  name: 'With an icon',
  render: () => (
    <Button className="flex items-center gap-2">
      <ShoppingBasket aria-hidden className="size-5" strokeWidth={1.75} />
      To the shopping list
    </Button>
  ),
}

/**
 * An icon alone, round, 44 pixels. Its `label` is required: it is what a screen reader says. Large and main once: New
 * chore, floating over Today.
 */
export const IconButtons: Story = {
  name: 'Icon buttons',
  render: () => (
    <div className="flex flex-wrap items-center gap-2">
      <IconButton icon={Pencil} label="Change the list" />
      <IconButton icon={LayoutList} label="Aisles" />
      <IconButton icon={Ellipsis} label="More" />
      <IconButton icon={X} iconSize="s" label="Take it off the list" />
      <IconButton icon={ArrowLeft} iconSize="l" label="Back to Today" href="#" />
      <IconButton icon={Plus} label="Add" kind="main" />
      <IconButton icon={Plus} label="New chore" kind="main" size="l" />
      <IconButton icon={Pencil} label="Change" disabled />
    </div>
  ),
}
