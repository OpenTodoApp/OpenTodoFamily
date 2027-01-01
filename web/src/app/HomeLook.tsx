import { Check, ImagePlus } from 'lucide-react'
import { useRef, useState } from 'react'
import { colours, type LookInput } from '../household/home'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Card, Section } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { tones } from './colour'
import { useSession } from './context'
import { CheckField } from '../ui/fields'
import { jpeg, pictures } from './jpeg'

const longest = 1600
const limit = 300 * 1024

async function scaled(file: File) {
  const picture = await createImageBitmap(file)
  const by = Math.min(1, longest / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * by)
  canvas.height = Math.round(picture.height * by)
  const on = canvas.getContext('2d')!
  on.imageSmoothingQuality = 'high'
  on.fillStyle = '#fff'
  on.fillRect(0, 0, canvas.width, canvas.height)
  on.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  return jpeg(canvas, limit)
}

/** The colour and the picture of the home, the same on every device. */
export function HomeLook() {
  const t = useMessages()
  const say = useSay()
  const { act, allowed, household, shared } = useSession()
  const choose = useRef<HTMLInputElement>(null)
  const [unread, setUnread] = useState(false)
  if (shared || !allowed('people')) return null
  const now = household.colour || colours[0]
  const set = (input: LookInput) => {
    const undo = act({ type: 'setLook', ...input })
    if (undo) say(t.lookChanged, undo)
  }
  return (
    <Section title={t.homeLook}>
      <Card className="flex flex-col gap-4">
        <div role="group" aria-label={t.homeColour} className="-m-1 flex flex-wrap gap-1">
          {colours.map((c) => {
            const [hue, strength] = c === 'green' ? [163, 1] : tones[c]
            return (
              <button
                key={c}
                type="button"
                aria-label={t.homeColours[c]}
                aria-pressed={c === now}
                onClick={() => c !== now && set({ colour: c })}
                className="grid size-11 place-items-center rounded-full text-transparent aria-pressed:text-white"
              >
                <span
                  className="grid size-9 place-items-center rounded-full"
                  style={{ background: `oklch(0.5 ${0.12 * strength} ${hue})` }}
                >
                  <Check aria-hidden className="size-5" strokeWidth={2.5} />
                </span>
              </button>
            )
          })}
        </div>
        {household.picture && (
          <img src={household.picture} alt={t.homePicture} className="aspect-[2/1] w-full rounded-xl object-cover" />
        )}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => choose.current!.click()} className="flex items-center gap-2">
            <ImagePlus aria-hidden className="size-5" strokeWidth={1.75} />
            {household.picture ? t.anotherPicture : t.choosePicture}
          </Button>
          {household.picture && (
            <Button kind="quiet" onClick={() => set({ picture: '' })}>
              {t.removePicture}
            </Button>
          )}
        </div>
        <CheckField label={t.pictureOnTop} on={!household.plain} set={(on) => set({ plain: !on })} />
        {unread && <p role="alert">{t.photoUnread}</p>}
        <input
          ref={choose}
          type="file"
          accept={pictures}
          aria-label={t.choosePicture}
          hidden
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            setUnread(false)
            scaled(file).then(
              (picture) => set({ picture }),
              () => setUnread(true),
            )
          }}
        />
      </Card>
    </Section>
  )
}
