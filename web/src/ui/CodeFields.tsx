import { useMessages } from '../i18n'
import { Button } from './controls'
import { TextField } from './fields'

/** The second factor, for signing in, for setup and for sharing a list. */
export function CodeFields({
  code,
  setCode,
  recovery,
  setRecovery,
}: {
  code: string
  setCode: (code: string) => void
  recovery: boolean
  setRecovery: (on: boolean) => void
}) {
  const t = useMessages()
  return (
    <>
      <TextField
        key={String(recovery)}
        label={recovery ? t.door.recovery : t.door.code}
        hint={recovery ? undefined : t.door.codeHint}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        inputMode={recovery ? 'text' : 'numeric'}
        autoComplete="one-time-code"
        autoFocus
        required
      />
      {!recovery && (
        <Button
          kind="quiet"
          onClick={() => {
            setCode('')
            setRecovery(true)
          }}
          className="-my-2 -ml-4 self-start"
        >
          {t.door.useRecovery}
        </Button>
      )}
    </>
  )
}
