import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { HouseholdStore } from '../household/store'
import { problem, useMessages } from '../i18n'

type Say = (text: string, undo?: () => void) => void
const SayContext = createContext<Say>(() => {})
export const useSay = () => useContext(SayContext)
/** What was said last, while it shows: for a screen the app draws, which shows it itself. */
const SaidContext = createContext<{ text: string; undo?: () => void; n: number } | undefined>(undefined)
export const useSaid = () => useContext(SaidContext)

/** One line above the navigation that says what happened and can take it back. */
export function ToastArea({ onRefusal, children }: { onRefusal: HouseholdStore['onRefusal']; children: ReactNode }) {
  const t = useMessages()
  const [line, setLine] = useState<{ text: string; undo?: () => void; n: number }>()
  const n = useRef(0)
  const say = useCallback<Say>((text, undo) => setLine({ text, undo, n: ++n.current }), [])
  useEffect(() => onRefusal((code) => say(problem(t, code))), [onRefusal, say, t])
  useEffect(() => {
    if (!line) return
    const timer = setTimeout(() => setLine(undefined), 7000)
    return () => clearTimeout(timer)
  }, [line])
  return (
    <SayContext value={say}>
      <SaidContext value={line}>{children}</SaidContext>
      <div
        role="status"
        className="toast pointer-events-none fixed inset-x-0 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] z-10 wide:bottom-20 barred:bottom-[calc(5rem+env(safe-area-inset-bottom))] flex justify-center px-4"
      >
        {line && (
          <div
            key={line.n}
            className="arrives pointer-events-auto flex w-full max-w-2xl items-center gap-2 rounded-xl wide:w-auto bg-ink px-4 py-1 text-page has-[button]:pr-1 shadow-lg"
          >
            <span className="min-w-0 flex-1 py-2 break-words">{line.text}</span>
            {line.undo && (
              <button
                type="button"
                className="min-h-11 shrink-0 rounded-xl px-3 font-semibold underline underline-offset-4"
                onClick={() => {
                  line.undo?.()
                  setLine(undefined)
                }}
              >
                {t.undo}
              </button>
            )}
          </div>
        )}
      </div>
    </SayContext>
  )
}
