import type { Meta, StoryObj } from '@storybook/react-vite'
import type { Lang } from '../i18n'
import { Screen, withSession } from '../stories/session'
import { AtAGlance } from './AtAGlance'
import { Frame } from './shared'
import { YouFirst } from './YouFirst'

/**
 * Today on one's own phone, three ways, for the maintainer to choose one. The proposals tick, take and undo like the
 * app; their header and bar are drawn only. Nothing here reaches a build.
 */
const meta = {
  title: 'Proposals/Today',
  parameters: { layout: 'fullscreen', home: {} },
  decorators: [withSession],
} satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

/** As it is now, to compare. */
export const Now: Story = {
  render: (_, { globals }) => <Screen at="today" lang={(globals.locale as Lang) ?? 'en'} />,
}

/** A: what is mine, in my colour; what anyone can take, as tiles; the others behind their faces. */
export const YouFirstA: Story = {
  name: 'A. You first',
  render: () => (
    <Frame>
      <YouFirst />
    </Frame>
  ),
}

/** B: the day as a line of time with now on it; each person as a row of pictures, as on the kitchen tablet. */
export const AtAGlanceB: Story = {
  name: 'B. The home at a glance',
  render: () => (
    <Frame>
      <AtAGlance />
    </Frame>
  ),
}
