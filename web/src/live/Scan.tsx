import { ScanLine } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useMessages } from '../i18n'
import { Button, Sheet } from '../ui/controls'

interface Detector {
  detect: (source: CanvasImageSource) => Promise<{ rawValue: string }[]>
}
declare global {
  interface Window {
    BarcodeDetector?: new (options: { formats: string[] }) => Detector
  }
}

/** The camera reads codes only where the browser has a code reader and the page is private (https or this computer). */
export const canScan = () =>
  typeof window !== 'undefined' &&
  !!window.BarcodeDetector &&
  window.isSecureContext &&
  !!navigator.mediaDevices?.getUserMedia

/** An OpenTodo address in a scanned code: http or https, nothing after the host that matters. */
export function addressIn(text: string): string | undefined {
  try {
    const u = new URL(text.trim())
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.origin : undefined
  } catch {
    return undefined
  }
}

/** Reads the code OpenTodo shows in Settings, Security, "Connect an app". Absent where the camera cannot. */
export function ScanButton({ onAddress }: { onAddress: (address: string) => void }) {
  const t = useMessages()
  const [open, setOpen] = useState(false)
  if (!canScan()) return null
  return (
    <>
      <Button kind="quiet" onClick={() => setOpen(true)} className="-ml-3 flex items-center gap-1.5 self-start">
        <ScanLine aria-hidden className="size-4" strokeWidth={2} />
        {t.door.scan}
      </Button>
      {open && (
        <ScanSheet
          onClose={() => setOpen(false)}
          onAddress={(a) => {
            setOpen(false)
            onAddress(a)
          }}
        />
      )}
    </>
  )
}

function ScanSheet({ onAddress, onClose }: { onAddress: (address: string) => void; onClose: () => void }) {
  const t = useMessages()
  const video = useRef<HTMLVideoElement>(null)
  const [failed, setFailed] = useState(false)
  const found = useRef(onAddress)
  useEffect(() => {
    found.current = onAddress
  }, [onAddress])
  useEffect(() => {
    let stream: MediaStream | undefined
    let timer: number | undefined
    let over = false
    const detector = new window.BarcodeDetector!({ formats: ['qr_code'] })
    const look = async () => {
      if (over || !video.current || video.current.readyState < 2) return
      const codes = await detector.detect(video.current).catch(() => [])
      const address = codes.map((c) => addressIn(c.rawValue)).find(Boolean)
      if (address && !over) {
        over = true
        found.current(address)
      }
    }
    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then(async (s) => {
        stream = s
        if (over) return s.getTracks().forEach((track) => track.stop())
        video.current!.srcObject = s
        await video.current!.play().catch(() => {})
        timer = window.setInterval(() => void look(), 300)
      })
      .catch(() => setFailed(true))
    return () => {
      over = true
      window.clearInterval(timer)
      stream?.getTracks().forEach((track) => track.stop())
    }
  }, [])
  return (
    <Sheet title={t.door.scanTitle} onClose={onClose}>
      {failed ? (
        <p role="alert">{t.door.scanFailed}</p>
      ) : (
        <video ref={video} muted playsInline className="aspect-square w-full rounded-xl bg-well object-cover" />
      )}
      <p className="text-soft">{t.door.scanWhere}</p>
    </Sheet>
  )
}
