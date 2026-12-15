import { useId, type ComponentProps } from 'react'
import { labelClass } from './layout'

/** Fields: only forms need them, so they come with the forms and not with Today. */
export function TextField({
  label,
  hint,
  note,
  error,
  ...props
}: ComponentProps<'input'> & { label: string; hint?: string; note?: string; error?: string }) {
  const id = useId()
  const noteId = useId()
  const described = [note && noteId, error && id].filter(Boolean).join(' ')
  return (
    <label className="block">
      <span className={`mb-1.5 block ${labelClass}`}>{label}</span>
      <input
        {...props}
        placeholder={hint}
        aria-invalid={!!error}
        aria-describedby={described || undefined}
        className="min-h-12 w-full rounded-xl border border-edge bg-card px-4 py-2 placeholder:text-soft"
      />
      {note && (
        <span id={noteId} className="mt-1.5 block text-sm text-soft">
          {note}
        </span>
      )}
      {error && (
        <span id={id} className="mt-1.5 block text-sm">
          {error}
        </span>
      )}
    </label>
  )
}

export function TextArea({ label, hint, ...props }: ComponentProps<'textarea'> & { label: string; hint?: string }) {
  return (
    <label className="block">
      <span className={`mb-1.5 block ${labelClass}`}>{label}</span>
      <textarea
        {...props}
        placeholder={hint}
        className="field-sizing-content max-h-[50dvh] min-h-24 w-full rounded-xl border border-edge bg-card px-4 py-2.5 placeholder:text-soft"
      />
    </label>
  )
}

export function CheckField({
  label,
  hint,
  on,
  set,
}: {
  label: string
  hint?: string
  on: boolean
  set: (on: boolean) => void
}) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input
        type="checkbox"
        checked={on}
        onChange={(e) => set(e.target.checked)}
        className="size-6 shrink-0 accent-(--act)"
      />
      <span>
        <span className="block">{label}</span>
        {hint && <span className="block text-sm text-soft">{hint}</span>}
      </span>
    </label>
  )
}
