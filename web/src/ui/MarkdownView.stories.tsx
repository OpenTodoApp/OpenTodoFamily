import type { Meta, StoryObj } from '@storybook/react-vite'
import { Card } from './layout'
import { Markdown } from './MarkdownView'

const source = `## Before
Take the butter out an hour ahead, and **read it all** first.

1. Cut the *leeks*.
2. Bake for ~~30~~ 40 minutes.
   - Turn the tray once.

- [x] flour
- [ ] eggs

> Let it rest.

From [Nonna](https://example.org/pie), also https://example.org/more, at \`200 °C\`.`

/**
 * A text of the home, as it was written: a recipe, what "done" means, what a room has in it. Check lists are read here
 * and ticked in OpenTodo.
 */
const meta = {
  title: 'Components/Written text',
  component: Markdown,
  args: { source },
  render: (args) => (
    <Card>
      <Markdown {...args} />
    </Card>
  ),
} satisfies Meta<typeof Markdown>
export default meta
type Story = StoryObj<typeof meta>

export const Written: Story = {}
