import type { Meta, StoryObj } from '@storybook/react-vite'
import type { ReactNode } from 'react'
import { tones } from '../app/colour'
import { pictures } from '../household/pictures'
import { hues } from '../household/types'
import { ChorePicture } from '../ui/ChorePicture'
import { Face } from '../ui/Face'
import { faceIcons } from '../ui/icons'
import { labelClass } from '../ui/layout'
import { RoomIcon } from '../ui/RoomIcon'

/** What every part is made of. The values live in `src/index.css`; a test keeps their contrast. */
const meta = { title: 'Foundations', parameters: { layout: 'padded' } } satisfies Meta
export default meta
type Story = StoryObj<typeof meta>

const Group = ({ title, note, children }: { title: string; note?: string; children: ReactNode }) => (
  <section className="mb-8 flex flex-col gap-3">
    <h2 className="text-lg font-semibold">{title}</h2>
    {note && <p className="max-w-prose text-soft">{note}</p>}
    {children}
  </section>
)

const Swatch = ({ name, use, on }: { name: string; use: string; on?: string }) => (
  <div className="flex items-center gap-3">
    <span
      className="grid size-14 shrink-0 place-items-center rounded-xl border border-line text-sm font-semibold"
      style={{ background: `var(--${name})`, color: on ? `var(--${on})` : undefined }}
    >
      {on && 'Aa'}
    </span>
    <span>
      <code className="block text-sm">--{name}</code>
      <span className="block text-sm text-soft">{use}</span>
    </span>
  </div>
)

const surfaces: [string, string][] = [
  ['page', 'The ground of every screen'],
  ['card', 'Cards, rows, fields'],
  ['well', 'A plain button; the current place in the bar'],
  ['tint', 'What is chosen: a chip, a view'],
  ['line', 'Between rows, around cards'],
  ['edge', 'Around a field or a tick'],
]
const inks: [string, string, string?][] = [
  ['ink', 'Text'],
  ['soft', 'Labels, details, what is done: 4.5 to 1'],
  ['link', 'Quiet actions and links'],
  ['act', 'The one main action', 'on-act'],
]

/** The colours of the interface, light or dark as the toolbar says. The home's colour tints them. */
export const Colours: Story = {
  render: () => (
    <>
      <Group title="Surfaces" note="Grey page, white cards. There is no red for what is late: nothing is late here.">
        <div className="grid gap-3 sm:grid-cols-2">
          {surfaces.map(([name, use]) => (
            <Swatch key={name} name={name} use={use} />
          ))}
        </div>
      </Group>
      <Group title="Text and actions">
        <div className="grid gap-3 sm:grid-cols-2">
          {inks.map(([name, use, on]) => (
            <div key={name} className="flex items-center gap-3">
              {on ? (
                <Swatch name={name} use={use} on={on} />
              ) : (
                <>
                  <span
                    className="grid size-14 shrink-0 place-items-center rounded-xl bg-card text-2xl font-semibold"
                    style={{ color: `var(--${name})` }}
                  >
                    Aa
                  </span>
                  <span>
                    <code className="block text-sm">--{name}</code>
                    <span className="block text-sm text-soft">{use}</span>
                  </span>
                </>
              )}
            </div>
          ))}
        </div>
      </Group>
      <Group
        title="People"
        note="Each person has a colour of their own, for their face and their column. Text in it uses the darker --on- colour, 4.5 to 1. The full one is for what is all theirs: their tiles, the band of their column, their drawing. A person is never only a colour: the face has a drawing or a letter, and a name for screen readers."
      >
        <div className="flex flex-wrap gap-3">
          {hues.map((hue) => (
            <span
              key={hue}
              className="grid h-14 w-24 place-items-center rounded-xl text-sm font-medium"
              style={{ background: `var(--${hue})`, color: `var(--on-${hue})` }}
            >
              {hue}
            </span>
          ))}
          {hues.map((hue) => (
            <span
              key={hue}
              className="grid h-14 w-24 place-items-center rounded-xl text-sm font-medium"
              style={{ background: `var(--${hue}-full)`, color: `var(--on-${hue}-full)` }}
            >
              {hue}-full
            </span>
          ))}
        </div>
      </Group>
      <Group
        title="The home's colour"
        note="Chosen in Settings. It changes the page, the tint and the main action, never the people's colours. Try them in the toolbar."
      >
        <div className="flex flex-wrap gap-2">
          {['green', ...Object.keys(tones)].map((c) => {
            const [hue, strength] = tones[c as keyof typeof tones] ?? [160, 1]
            return (
              <span key={c} className="flex flex-col items-center gap-1 text-sm text-soft">
                <span
                  className="size-11 rounded-full"
                  style={{ background: c === 'green' ? '#047857' : `oklch(0.5 ${0.12 * strength} ${hue})` }}
                />
                {c}
              </span>
            )
          })}
        </div>
      </Group>
    </>
  ),
}

const sizes: [string, string, string][] = [
  ['font-display text-title font-bold tracking-tight', 'Title · 28', 'The name of a place, once at the top'],
  ['font-display text-xl font-bold tracking-tight', 'Section · 20', 'A heading where the new look is: Today'],
  ['text-xl font-semibold', 'Large · 20', 'A column on the shared screen, a recipe'],
  ['text-lg font-semibold', 'Heading · 18', 'The title of a sheet, of the week'],
  ['text-base', 'Body · 16', 'Rows, buttons, everything else. Fields never smaller, or phones zoom in'],
  [labelClass, 'Label · 14', 'Above a group, above a field'],
  ['text-sm text-soft', 'Detail · 14', 'Under a title in a row'],
  ['text-xs', 'Small · 12', 'Only under the icons of the bar'],
]

/** Inter for text and Familjen Grotesk for titles, in a few sizes. On a shared screen from 600 pixels, every size is 22/16 larger. */
export const Type: Story = {
  render: () => (
    <Group
      title="Letters"
      note="Inter for everything one reads, Familjen Grotesk for titles; both kept with the app. Sizes are in rem, so the shared screen makes all of them larger at once. One at a time and the screen at rest use 2xl to 5xl, to be read from across the room."
    >
      <div className="flex flex-col divide-y divide-line rounded-card bg-card">
        {sizes.map(([className, name, use]) => (
          <div key={name} className="flex flex-col gap-1 px-4 py-3 sm:flex-row sm:items-baseline sm:gap-6">
            <span className="w-28 shrink-0 text-sm text-soft">{name}</span>
            <span className={`min-w-0 flex-1 ${className}`}>Feed the cat</span>
            <span className="text-sm text-soft sm:w-64">{use}</span>
          </div>
        ))}
      </div>
    </Group>
  ),
}

const spaces: [string, string][] = [
  ['gap-2 · 8', 'Between a heading and its card; between chips'],
  ['gap-3 · 12', 'Inside a card or a row, between its parts'],
  ['gap-5 · 20', 'Between the parts of a sheet'],
  ['gap-6 · 24', 'Between the sections of a screen'],
  ['gap-8 · 32', 'Between the groups of Home and Settings, which are many and small'],
]
const shapes: [string, string, string][] = [
  ['rounded-card', '16', 'Cards and lists'],
  ['rounded-xl', '12', 'Buttons, chips, fields'],
  ['rounded-2xl', '16', 'The top of a sheet on a phone'],
  ['rounded-full', 'round', 'Faces, ticks, icon buttons, the bar'],
]
const heights: [string, string][] = [
  ['min-h-11 · 44', 'The smallest target: buttons, chips, icon buttons'],
  ['min-h-12 · 48', 'Fields; compact rows, as in Settings'],
  ['min-h-14 · 56', 'Rows; the tick is a 56 pixel target'],
  ['size-16 · 64', 'New chore, floating over Today'],
]

/** Space on a scale of 4 pixels, few radii, and targets for a finger. */
export const SpaceAndShape: Story = {
  name: 'Space and shape',
  render: () => (
    <>
      <Group title="Space">
        <div className="flex flex-col gap-2">
          {spaces.map(([name, use]) => (
            <div key={name} className="flex items-center gap-4">
              <span className="h-4 shrink-0 rounded bg-act" style={{ width: `${Number(name.split('· ')[1]) * 2}px` }} />
              <code className="w-24 shrink-0 text-sm">{name}</code>
              <span className="text-sm text-soft">{use}</span>
            </div>
          ))}
        </div>
      </Group>
      <Group title="Corners">
        <div className="flex flex-wrap gap-4">
          {shapes.map(([className, px, use]) => (
            <div key={className} className="flex w-36 flex-col gap-2">
              <span className={`h-16 border border-line bg-card ${className}`} />
              <code className="text-sm">
                {className} · {px}
              </code>
              <span className="text-sm text-soft">{use}</span>
            </div>
          ))}
        </div>
      </Group>
      <Group title="Targets" note="Nothing a finger taps is smaller than 44 by 44 pixels, also when it looks smaller.">
        <div className="flex flex-col gap-2">
          {heights.map(([name, use]) => (
            <div key={name} className="flex items-center gap-4">
              <span
                className="w-14 shrink-0 rounded-xl border border-dashed border-edge"
                style={{ height: `${Number(name.split('· ')[1])}px` }}
              />
              <code className="w-28 shrink-0 text-sm">{name}</code>
              <span className="text-sm text-soft">{use}</span>
            </div>
          ))}
        </div>
      </Group>
      <Group
        title="Shadow"
        note="Only what floats over the screen has one: the bar, the field of a list, New chore, the toast."
      >
        <span className="h-14 w-64 rounded-full border border-line bg-card shadow-lg" />
      </Group>
    </>
  ),
}

const Tile = ({ name, children }: { name: string; children: ReactNode }) => (
  <span className="flex w-20 flex-col items-center gap-1 text-center text-xs text-soft">
    {children}
    <span className="w-full truncate">{name}</span>
  </span>
)

/**
 * Lucide icons, drawn with a line of 1.75 at 20 pixels (16 for a cross, 24 at the top of a screen). An icon is never
 * alone without a name: beside a word, or in an `IconButton` with a `label`.
 */
export const Icons: Story = {
  render: () => (
    <>
      <Group
        title="Faces"
        note="A person who has no photo chooses one of these, shown in their colour. Things come first and have no eyes: not everyone wants to be an animal."
      >
        <div className="flex flex-wrap gap-2">
          {faceIcons.map((icon, i) => (
            <Tile key={icon} name={icon}>
              <Face
                person={{ id: icon, name: icon, icon, hue: hues[i % hues.length], account: false }}
                size="l"
                hidden
              />
            </Tile>
          ))}
        </div>
      </Group>
      <Group
        title="Pictures of chores"
        note="For those who do not read yet: guessed from the title or the room, or chosen under More."
      >
        <div className="flex flex-wrap gap-2">
          {pictures.map((name) => (
            <Tile key={name} name={name}>
              <ChorePicture picture={name} />
            </Tile>
          ))}
        </div>
      </Group>
      <Group title="Rooms" note="Known by the words people use, in English and Italian; a house for any other.">
        <div className="flex flex-wrap gap-2">
          {[
            'Kitchen',
            'Bathroom',
            'Living room',
            'Kids room',
            'Bedroom',
            'Hall',
            'Laundry',
            'Pets',
            'Garden',
            'Attic',
          ].map((name) => (
            <Tile key={name} name={name}>
              <span className="grid size-11 place-items-center">
                <RoomIcon name={name} />
              </span>
            </Tile>
          ))}
        </div>
      </Group>
    </>
  ),
}

/** Short, and only where it says something. With reduced motion asked for, there is none. */
export const Motion: Story = {
  render: () => (
    <Group
      title="Motion"
      note="Things arrive in 0.18 seconds from a little below (.arrives); a tick pops once (.pops), and the row goes 0.2 seconds later so the tick is seen. Nothing moves to call for attention."
    >
      <div className="flex gap-6">
        <span className="arrives rounded-xl bg-card px-4 py-3">.arrives</span>
        <span className="pops grid size-10 place-items-center rounded-full bg-act text-on-act">✓</span>
      </div>
    </Group>
  ),
}
