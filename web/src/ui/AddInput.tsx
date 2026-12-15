import { Plus } from 'lucide-react'
import { useMessages } from '../i18n'

/** A field with a round Add at its end, shown once something is typed. Enter adds too. */
export function AddInput({
  label,
  value,
  onChange,
  onAdd,
  floating,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  onAdd: () => void
  /** Over the screen, as the field at the bottom of a list. */
  floating?: boolean
}) {
  const t = useMessages()
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onAdd()
      }}
      className={`flex items-center border bg-card pr-1 ${floating ? 'rounded-full border-line shadow-lg focus-within:border-edge' : 'rounded-xl border-edge'}`}
    >
      <input
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        enterKeyHint="done"
        autoComplete="off"
        className={`min-w-0 flex-1 placeholder:text-soft ${floating ? 'min-h-13 rounded-full px-5' : 'min-h-12 rounded-xl px-4'}`}
      />
      {value.trim() && (
        <button
          type="submit"
          aria-label={t.add}
          className="grid size-11 place-items-center rounded-full bg-act text-on-act"
        >
          <Plus aria-hidden className="size-5" strokeWidth={2} />
        </button>
      )}
    </form>
  )
}
