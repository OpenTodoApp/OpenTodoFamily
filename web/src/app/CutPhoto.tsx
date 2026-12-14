import { useEffect, useRef, useState } from 'react'
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'

/** What is sent: enough for the largest face on a sharp screen, and nothing else of the picture. */
const size = 256
const limit = 38 * 1024
const most = 5

interface Cut {
  /** The middle of what is shown, in the picture's own pixels. */
  x: number
  y: number
  zoom: number
}

const between = (low: number, value: number, high: number) => Math.min(Math.max(value, low), high)

/** Keeps the circle inside the picture. */
function inside({ width, height }: ImageBitmap, { x, y, zoom }: Cut): Cut {
  const z = between(1, zoom, most)
  const half = Math.min(width, height) / z / 2
  return { x: between(half, x, width - half), y: between(half, y, height - half), zoom: z }
}

function draw(canvas: HTMLCanvasElement, picture: ImageBitmap, { x, y, zoom }: Cut) {
  const side = Math.min(picture.width, picture.height) / zoom
  const on = canvas.getContext('2d')!
  on.imageSmoothingQuality = 'high'
  on.fillStyle = '#fff' // behind a picture one can see through
  on.fillRect(0, 0, canvas.width, canvas.height)
  on.drawImage(picture, x - side / 2, y - side / 2, side, side, 0, 0, canvas.width, canvas.height)
}

function cutOut(picture: ImageBitmap, cut: Cut) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas, picture, cut)
  for (let quality = 0.86; ; quality -= 0.12) {
    const address = canvas.toDataURL('image/jpeg', quality)
    if ((address.length * 3) / 4 < limit || quality < 0.3) return address
  }
}

/** Moves and enlarges a picture inside a circle: with a finger or two, the mouse, or the arrow keys. */
export default function CutPhoto({
  file,
  onDone,
  onCancel,
}: {
  file: File
  onDone: (address: string) => void
  onCancel: () => void
}) {
  const t = useMessages()
  const canvas = useRef<HTMLCanvasElement>(null)
  const fingers = useRef(new Map<number, { x: number; y: number }>())
  const [picture, setPicture] = useState<ImageBitmap | 'unread'>()
  const [cut, setCut] = useState<Cut>()

  useEffect(() => {
    let over = false
    createImageBitmap(file).then(
      (read) => {
        if (over) return read.close()
        setPicture(read)
        // Faces are above the middle of a tall picture.
        setCut(inside(read, { x: read.width / 2, y: read.height * (read.height > read.width ? 0.4 : 0.5), zoom: 1 }))
      },
      () => over || setPicture('unread'),
    )
    return () => void (over = true)
  }, [file])
  useEffect(() => {
    if (picture && picture !== 'unread' && cut) draw(canvas.current!, picture, cut)
  }, [picture, cut])

  if (picture === 'unread')
    return (
      <div role="alert" className="flex flex-col gap-4">
        <p>{t.photoUnread}</p>
        <Button onClick={onCancel}>{t.uncut}</Button>
      </div>
    )
  const change = (to: (now: Cut, pixel: number) => Cut) =>
    picture &&
    setCut((now) => {
      if (!now) return now
      // How many of the picture's pixels one of the screen is.
      const pixel = Math.min(picture.width, picture.height) / now.zoom / canvas.current!.clientWidth
      return inside(picture, to(now, pixel))
    })
  const move = (x: number, y: number) => change((c, pixel) => ({ ...c, x: c.x - x * pixel, y: c.y - y * pixel }))
  const enlarge = (by: number) => change((c) => ({ ...c, zoom: c.zoom * by }))

  const onPointerMove = (e: React.PointerEvent) => {
    const before = fingers.current.get(e.pointerId)
    if (!before) return
    const now = { x: e.clientX, y: e.clientY }
    const other = [...fingers.current].find(([id]) => id !== e.pointerId)?.[1]
    fingers.current.set(e.pointerId, now)
    if (other) {
      const apart = (p: { x: number; y: number }) => Math.max(Math.hypot(p.x - other.x, p.y - other.y), 1)
      enlarge(apart(now) / apart(before))
    }
    const share = other ? 2 : 1
    move((now.x - before.x) / share, (now.y - before.y) / share)
  }
  const lifted = (e: React.PointerEvent) => void fingers.current.delete(e.pointerId)
  const keys: Record<string, [number, number]> = {
    ArrowLeft: [10, 0],
    ArrowRight: [-10, 0],
    ArrowUp: [0, 10],
    ArrowDown: [0, -10],
  }
  return (
    <div className="flex flex-col gap-5">
      <div
        role="group"
        aria-label={t.movePhoto}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the arrow keys move what is inside
        tabIndex={0}
        onKeyDown={(e) => {
          const by = keys[e.key]
          if (!by) return
          e.preventDefault()
          move(...by)
        }}
        onWheel={(e) => enlarge(e.deltaY < 0 ? 1.08 : 1 / 1.08)}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId)
          fingers.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
        }}
        onPointerMove={onPointerMove}
        onPointerUp={lifted}
        onPointerCancel={lifted}
        className="mx-auto aspect-square w-full max-w-72 cursor-grab touch-none overflow-hidden rounded-full bg-well active:cursor-grabbing"
      >
        <canvas ref={canvas} width={576} height={576} className="size-full" />
      </div>
      <label className="flex flex-col gap-1 text-sm font-medium text-soft">
        {t.enlarge}
        <input
          type="range"
          min={1}
          max={most}
          step={0.01}
          value={cut?.zoom ?? 1}
          onChange={(e) => {
            const zoom = Number(e.target.value)
            change((c) => ({ ...c, zoom }))
          }}
          className="h-11 w-full accent-(--act)"
        />
      </label>
      <div className="flex gap-3 *:flex-1">
        <Button onClick={onCancel}>{t.uncut}</Button>
        <Button kind="main" disabled={!picture || !cut} onClick={() => onDone(cutOut(picture!, cut!))}>
          {t.usePhoto}
        </Button>
      </div>
    </div>
  )
}
