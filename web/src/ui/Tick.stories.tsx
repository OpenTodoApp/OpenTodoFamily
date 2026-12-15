import type { Meta, StoryObj } from '@storybook/react-vite'
import { pictures } from '../household/pictures'
import { hues } from '../household/types'
import { ChorePicture } from './ChorePicture'
import { Tick } from './Tick'

/** The round button that says something is done: a 56 pixel target around a 24 pixel circle, filled for a moment. */
const meta = {
  title: 'Components/Tick',
  component: Tick,
  args: { label: 'Feed the cat is done', onClick: () => {} },
} satisfies Meta<typeof Tick>
export default meta
type Story = StoryObj<typeof meta>

export const Open: Story = {}
export const Done: Story = { args: { done: true } }

/**
 * On the kitchen tablet, each chore has a picture in the colour of whose it is, so that someone who does not read yet
 * finds theirs; a tick once done; an empty frame when nothing fits.
 */
export const Pictures: Story = {
  render: () => (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {pictures.map((p, i) => (
          <ChorePicture key={p} picture={p} hue={hues[i % hues.length]} />
        ))}
      </div>
      <div className="flex items-center gap-2">
        <ChorePicture picture="paw-print" hue="orange" />
        <ChorePicture picture="paw-print" done />
        <ChorePicture />
        <ChorePicture picture="trash-2" hue="teal" size="xl" />
      </div>
    </div>
  ),
}
