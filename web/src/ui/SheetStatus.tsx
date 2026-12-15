import { useMessages } from '../i18n'
import { Button } from './controls'

/**
 * What just happened, with Undo, inside a sheet: the toast would be behind it. Empty, it is still there for screen
 * readers, and takes no room.
 */
export function SheetStatus({ line, onUndo }: { line?: { text: string; undo?: () => void }; onUndo: () => void }) {
  const t = useMessages()
  return (
    <div role="status" className={line ? 'flex min-h-11 flex-wrap items-center gap-x-2' : 'sr-only'}>
      {line?.text}
      {line?.undo && (
        <Button
          kind="quiet"
          onClick={() => {
            line.undo?.()
            onUndo()
          }}
        >
          {t.undo}
        </Button>
      )}
    </div>
  )
}
