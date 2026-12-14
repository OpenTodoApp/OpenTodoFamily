import { Camera } from 'lucide-react'
import { lazy, Suspense, useRef, useState } from 'react'
import { nameProblem } from '../household/people'
import { hues, type Hue, type Person } from '../household/types'
import { useMessages } from '../i18n'
import { Button, TextField } from '../ui/controls'
import { Face } from '../ui/Face'
import { faceIcons } from '../ui/icons'
import { useSay } from '../ui/Toast'
import { useSession } from './context'

const CutPhoto = lazy(() => import('./CutPhoto'))
const drawings = Object.keys(faceIcons) as (keyof typeof faceIcons)[]

/** The name of someone without an account, and the photo, or the drawing and colour, of anyone. */
export function Looks({ person, onDone }: { person?: Person; onDone: () => void }) {
  const t = useMessages()
  const say = useSay()
  const { act, household } = useSession()
  const taken = household.people.filter((p) => p !== person)
  const [name, setName] = useState(person?.name ?? '')
  const [icon, setIcon] = useState(
    () => person?.icon ?? drawings.find((d) => !taken.some((p) => p.icon === d)) ?? drawings[0],
  )
  const [hue, setHue] = useState<Hue>(() => person?.hue ?? hues.find((c) => !taken.some((p) => p.hue === c)) ?? hues[0])
  const [photo, setPhoto] = useState(person?.photo ?? '')
  const [file, setFile] = useState<File>()
  const choose = useRef<HTMLInputElement>(null)
  const problem = nameProblem(household.people, name, person?.id)
  const shown = { id: '', name: name || '?', icon, hue, account: false }

  if (file)
    return (
      <Suspense>
        <CutPhoto
          file={file}
          onCancel={() => setFile(undefined)}
          onDone={(address) => {
            setPhoto(address)
            setFile(undefined)
          }}
        />
      </Suspense>
    )

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || problem) return
    // Only a change is sent: the photo that is there already has an address and not the picture.
    const input = { name: name.trim(), icon, hue, photo: photo === (person?.photo ?? '') ? undefined : photo }
    const undo = act(person ? { type: 'changePerson', person: person.id, ...input } : { type: 'addPerson', ...input })
    if (undo) say(person ? t.changed(input.name) : t.added(input.name), undo)
    onDone()
  }
  const choice = 'grid size-11 place-items-center rounded-full aria-pressed:outline-2 aria-pressed:outline-link'

  return (
    <form onSubmit={save} className="flex flex-col gap-6">
      <div className="flex items-center gap-4">
        <Face person={{ ...shown, photo }} size="xl" hidden />
        <div className="flex min-w-0 flex-col items-start gap-2">
          <Button onClick={() => choose.current!.click()} className="flex items-center gap-2">
            <Camera aria-hidden className="size-5" strokeWidth={1.75} />
            {photo ? t.anotherPhoto : t.choosePhoto}
          </Button>
          {photo && (
            <Button kind="quiet" onClick={() => setPhoto('')} className="-my-1">
              {t.useDrawing}
            </Button>
          )}
        </div>
        <input
          ref={choose}
          type="file"
          // Named one by one, so that an iPhone hands over its own format as one of them.
          accept="image/jpeg,image/png,image/webp"
          aria-label={t.choosePhoto}
          hidden
          onChange={(e) => {
            setFile(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </div>
      {!person?.account && (
        <TextField
          label={t.personName}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus={!person}
          autoComplete="off"
          error={problem && t.errors[problem]}
        />
      )}
      {!photo && (
        <>
          <div
            role="group"
            aria-label={t.drawing}
            className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] justify-items-center gap-1"
          >
            {drawings.map((d) => (
              <button
                key={d}
                type="button"
                aria-label={t.drawings[d]}
                aria-pressed={d === icon}
                onClick={() => setIcon(d)}
                className={choice}
              >
                <Face person={{ ...shown, icon: d }} hidden />
              </button>
            ))}
          </div>
          <div
            role="group"
            aria-label={t.colour}
            className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] justify-items-center gap-1"
          >
            {hues.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={t.hues[c]}
                aria-pressed={c === hue}
                onClick={() => setHue(c)}
                className={choice}
              >
                <span className="size-8 rounded-full" style={{ background: `var(--on-${c})` }} />
              </button>
            ))}
          </div>
        </>
      )}
      <Button kind="main" type="submit" disabled={!name.trim() || !!problem}>
        {person ? t.save : t.add}
      </Button>
    </form>
  )
}
