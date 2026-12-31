import { ExternalLink } from 'lucide-react'
import { useMessages } from '../i18n'
import type { FamilyApp } from '../live/api'
import { CardList, Row } from '../ui/layout'
import { hasMark, Logo, type MarkedApp } from '../ui/Logo'
import { useSession } from './context'

/** Their names, which are never translated. */
const names: Record<MarkedApp, string> = {
  opentodo: 'OpenTodo',
  family: 'OpenTodo Family',
  read: 'OpenTodo Read',
  wall: 'OpenTodo Wall',
}

/** The apps this version can draw, each with its name, and its host when the same app is there twice. */
export function named(apps: FamilyApp[]) {
  const known = apps.flatMap(({ app, url }) => (hasMark(app) ? [{ app, url }] : []))
  return known.map((a) => ({
    ...a,
    name: known.some((b) => b !== a && b.app === a.app) ? `${names[a.app]} (${new URL(a.url).host})` : names[a.app],
  }))
}

/** The person's other apps of the family, at the foot of the rail: only their marks, one over the other. */
export function AppsInRail() {
  const t = useMessages()
  const apps = named(useSession().apps ?? [])
  if (!apps.length) return null
  return (
    <nav aria-label={t.yourApps} className="flex flex-col items-center">
      {apps.map((a) => (
        <a
          key={a.url}
          href={a.url}
          aria-label={a.name}
          title={a.name}
          className="grid size-12 place-items-center rounded-xl hover:bg-well active:opacity-80"
        >
          <Logo app={a.app} className="size-6" />
        </a>
      ))}
    </nav>
  )
}

/** The same where there is no rail, also when the app on a phone draws the bar: rows at the top of the settings. */
export function AppsInSettings() {
  const t = useMessages()
  const shown = named(useSession().apps ?? [])
  if (!shown.length) return null
  return (
    <nav aria-label={t.yourApps} className="wide:hidden barred:block">
      <CardList>
        {shown.map((a) => (
          <li key={a.url}>
            <Row
              href={a.url}
              start={<Logo app={a.app} className="size-6 shrink-0" />}
              title={a.name}
              end={<ExternalLink aria-hidden className="size-4 shrink-0 text-soft" strokeWidth={1.75} />}
            />
          </li>
        ))}
      </CardList>
    </nav>
  )
}
