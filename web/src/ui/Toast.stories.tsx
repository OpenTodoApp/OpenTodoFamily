import type { Meta, StoryObj } from '@storybook/react-vite'
import { Button } from './controls'
import { ToastArea, useSay } from './Toast'

/**
 * One line above the bar that says what just happened, for seven seconds, with Undo when it can be taken back. Every
 * change says something: nothing happens without a word.
 */
const meta = {
  title: 'Components/Toast',
  component: ToastArea,
  parameters: { layout: 'fullscreen' },
  decorators: [(Story) => <div className="h-[30rem] p-4">{Story()}</div>],
} satisfies Meta<typeof ToastArea>
export default meta
type Story = StoryObj<typeof meta>

function Say({ undo }: { undo?: boolean }) {
  const say = useSay()
  return (
    <Button onClick={() => say('Feed the cat is done', undo ? () => {} : undefined)}>
      {undo ? 'Tick, with Undo' : 'Say something'}
    </Button>
  )
}
function Shown({ undo }: { undo?: boolean }) {
  return (
    <ToastArea onRefusal={() => () => {}}>
      <div className="flex gap-2">
        <Say undo />
        <Say />
      </div>
      <Start undo={undo} />
    </ToastArea>
  )
}
function Start({ undo }: { undo?: boolean }) {
  const say = useSay()
  return <span ref={(el) => void (el && setTimeout(() => say('Feed the cat is done', undo ? () => {} : undefined)))} />
}

export const WithUndo: Story = {
  name: 'With Undo',
  args: { onRefusal: () => () => {}, children: null },
  render: () => <Shown undo />,
}
export const JustSaid: Story = { name: 'Just said', args: WithUndo.args, render: () => <Shown /> }
