// What waits for a yes of whoever may give one (OpenSpec changes stars-wait-for-a-yes and rewards), in Today on their own
// phone: the rewards someone asked for, and the chores someone says they did.
import { useMessages } from '../i18n'
import { Button } from '../ui/controls'
import { Face } from '../ui/Face'
import { Card, CardList, Section, SectionAction } from '../ui/layout'
import { useSay } from '../ui/Toast'
import { useSession } from './context'
import { Price, RewardDrawing } from './Rewards'
import { starWords } from './starWords'

export default function SayYes() {
  const m = useMessages()
  const t = starWords(m.lang)
  const say = useSay()
  const { act, household, person, personId, today } = useSession()
  // Nobody says yes to themselves.
  const wishes = (household.rewards?.asked ?? []).filter((w) => w.personId !== personId && person(w.personId))
  const waiting = household.stars?.waiting ?? []
  return (
    <>
      {wishes.map((w) => {
        const from = person(w.personId)!
        const answer = (on: boolean) =>
          say(
            on ? t.yesTo(`${from.name}, ${w.name}`) : t.keeps(from.name),
            act({ type: 'answerReward', reward: w.id, on }),
          )
        return (
          <Card key={w.id} className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Face person={from} size="m" hidden />
              <p className="min-w-0 flex-1">
                <span className="block text-sm text-soft">{t.asks(from.name)}</span>
                <span className="block font-semibold break-words">{w.name}</span>
                <Price stars={w.stars} />
              </p>
              <RewardDrawing icon={w.icon} className="size-12" />
            </div>
            <div className="flex gap-2 *:flex-1">
              <Button
                kind="main"
                disabled={(household.rewards!.left[w.personId] ?? 0) < w.stars}
                aria-label={`${t.yes}: ${from.name}, ${w.name}`}
                onClick={() => answer(true)}
              >
                {t.yes}
              </Button>
              <Button aria-label={`${t.notNow}: ${from.name}, ${w.name}`} onClick={() => answer(false)}>
                {t.notNow}
              </Button>
            </div>
          </Card>
        )
      })}
      {waiting.length > 0 && (
        <Section
          title={t.reallyDone}
          aria-label={t.reallyDone}
          action={
            waiting.length > 1 && (
              <SectionAction
                onClick={() => say(t.yesToAll, act({ type: 'confirm', waiting: waiting.map((w) => w.id) }))}
              >
                {t.yesToAll}
              </SectionAction>
            )
          }
        >
          <CardList>
            {waiting.map((w) => {
              const by = person(w.personId)
              return (
                <li key={w.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3">
                  {by && <Face person={by} size="m" />}
                  <span className="min-w-0 flex-1">
                    <span className="block break-words">{w.title}</span>
                    <span className="flex flex-wrap gap-x-2 text-sm text-soft">
                      <Price stars={w.stars} />
                      {w.day !== today && m.dayMonth(w.day)}
                    </span>
                  </span>
                  <span className="flex gap-2 max-[26rem]:w-full max-[26rem]:*:flex-1">
                    <Button
                      kind="main"
                      aria-label={`${t.yes}: ${w.title}`}
                      onClick={() => say(t.yesTo(w.title), act({ type: 'confirm', waiting: [w.id] }))}
                    >
                      {t.yes}
                    </Button>
                    <Button
                      aria-label={`${t.notYet}: ${w.title}`}
                      onClick={() => say(t.again(w.title), act({ type: 'notYet', item: w.id }))}
                    >
                      {t.notYet}
                    </Button>
                  </span>
                </li>
              )
            })}
          </CardList>
        </Section>
      )}
    </>
  )
}
