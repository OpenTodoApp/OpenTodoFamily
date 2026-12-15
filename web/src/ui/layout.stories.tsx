import type { Meta, StoryObj } from '@storybook/react-vite'
import { Cake, ChevronRight, Star } from 'lucide-react'
import type { Person } from '../household/types'
import { Button } from './controls'
import { Face } from './Face'
import { Card, CardList, Empty, quiet, Row, Section, SectionAction } from './layout'
import { RoomIcon } from './RoomIcon'

const sam: Person = { id: 'sam', name: 'Sam', icon: 'leaf', hue: 'green', account: true }
const bo: Person = { id: 'bo', name: 'Bo', icon: 'turtle', hue: 'teal', account: false }

/**
 * How a screen is put together: sections with a small heading, cards on the grey page, rows on a card, and what a
 * place says when it is empty.
 */
const meta = {
  title: 'Components/Layout',
  component: Section,
  args: { title: 'Dates', children: null },
  decorators: [(Story) => <div className="flex max-w-xl flex-col gap-6">{Story()}</div>],
} satisfies Meta<typeof Section>
export default meta
type Story = StoryObj<typeof meta>

/** A heading and rows; the heading may have one quiet action beside it, which does not make it taller. */
export const Sections: Story = {
  render: () => (
    <>
      <Section title="Who can?">
        <CardList>
          <li>
            <Row title="Take the bins out" detail="Kitchen" end={<Button kind="quiet">I'll take it</Button>} />
          </li>
        </CardList>
      </Section>
      <Section title="Dates" action={<SectionAction aria-label="Add a date">Add</SectionAction>}>
        <CardList>
          <li>
            <Row
              opens
              onClick={() => {}}
              start={<Cake aria-hidden className="size-5 shrink-0 text-soft" strokeWidth={1.75} />}
              title="Luce's birthday"
              detail="turns 8 · 26 October"
              end={<span className="font-medium">In 12 days</span>}
            />
          </li>
          <li>
            <Row
              opens
              onClick={() => {}}
              start={<Star aria-hidden className="size-5 shrink-0 text-soft" strokeWidth={1.75} />}
              title="Bo's school play"
              detail="18 October"
              end={<span className="font-medium">In 4 days</span>}
            />
          </li>
        </CardList>
      </Section>
    </>
  ),
}

/** Rows: 56 pixels, or 48 when `compact`. Something at the start, a title and a detail, something at the end. */
export const Rows: Story = {
  render: () => (
    <CardList>
      <li>
        <Row
          onClick={() => {}}
          opens
          start={<RoomIcon name="Kitchen" />}
          title="Kitchen"
          detail="2 things to do"
          end={<Face person={sam} />}
        />
      </li>
      <li>
        <Row
          onClick={() => {}}
          opens
          start={<RoomIcon name="Garden" />}
          title="Garden"
          detail="All is well"
          end={<span className="text-soft">Anyone</span>}
        />
      </li>
      <li>
        <Row href="#" title="A row that is a link, with a title long enough to need a second line on a phone" />
      </li>
      <li>
        <Row
          compact
          onClick={() => {}}
          title="Bo's school"
          end={
            <>
              <Face person={bo} />
              <ChevronRight aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />
            </>
          }
        />
      </li>
      <li>
        <Row compact title="Version" end={<span className="text-soft">0.4.0</span>} />
      </li>
    </CardList>
  ),
}

/** Nothing here: said kindly, in grey, with the one thing to do next when there is one. */
export const Empties: Story = {
  render: () => (
    <>
      <Empty>Nothing on the list.</Empty>
      <Empty action={<Button>Use it again</Button>}>All done. Everything is still here, ticked.</Empty>
      <Empty
        above={
          <div className="flex gap-1.5">
            <Face person={sam} size="m" />
            <Face person={bo} size="m" />
          </div>
        }
      >
        Nothing for today. Enjoy it.
      </Empty>
      <Empty
        action={
          <Button kind="main" onClick={() => {}}>
            Make a plan
          </Button>
        }
      >
        Tell Family which rooms you have, and it shares out what they need.
      </Empty>
    </>
  ),
}

/** A white surface with room inside, for a request or a notice. */
export const Cards: Story = {
  render: () => (
    <>
      <Card>The demo has none. In your home, the address of your OpenTodo is here.</Card>
      <Card className="flex flex-col items-start gap-3">
        <p>The shopping list was deleted in OpenTodo.</p>
        <Button>Make it again</Button>
      </Card>
    </>
  ),
}

/** A quiet way somewhere, with its icon: reads as a link, sits on the page. */
export const QuietLinks: Story = {
  name: 'Quiet links',
  render: () => (
    <a href="#" className={quiet}>
      <Star aria-hidden className="size-5" strokeWidth={1.75} />
      On the kitchen tablet
    </a>
  ),
}
