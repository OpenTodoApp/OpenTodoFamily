import { useMemo } from 'react'
import { qr } from './qr'

/**
 * The home's address as a QR code: a phone's app reads it at the first start, and a phone's camera opens the home in the
 * browser. Black on white whatever the look, so that every camera reads it.
 */
export function JoinCode({ address, label }: { address: string; label: string }) {
  const cells = useMemo(() => qr(address), [address])
  if (!cells) return null
  const size = cells.length
  const path = cells.flatMap((row, y) => row.map((on, x) => (on ? `M${x} ${y}h1v1h-1z` : ''))).join('')
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className="size-48 rounded-xl bg-white"
    >
      <path d={path} fill="#000" />
    </svg>
  )
}
