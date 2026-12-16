import {
  advanceAgent,
  handOff,
  initialInbox,
  moveTo,
  pressOne,
  select,
  startAgent,
  type Filter,
  type Inbox,
} from './inbox.ts'

export type Beat = {
  id: string
  caption: string
  holdMs: number
  filter: Filter
  handoffOpen: boolean
  composer: string
  apply: (inbox: Inbox) => Inbox
}

const stay = (inbox: Inbox) => inbox

export const BEATS: Beat[] = [
  {
    id: 'overview',
    caption: 'Thursday at Ashmere. Five things need Rowan before the steering.',
    holdMs: 2400,
    filter: 'open',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => select(inbox, 'vellum-cutover'),
  },
  {
    id: 'draft',
    caption: 'Mara’s reply is already in Rowan’s words. Nothing has gone out.',
    holdMs: 2000,
    filter: 'open',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => select(inbox, 'vellum-cutover'),
  },
  {
    id: 'approve',
    caption: '1 sends it. The reply is marked done, and it stays in this browser.',
    holdMs: 2600,
    filter: 'open',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => select(pressOne(inbox, 'vellum-cutover'), 'vellum-cutover'),
  },
  {
    id: 'slack',
    caption: 'Noah is on the SA floor. The answer about the four-week promise is drafted.',
    holdMs: 1800,
    filter: 'open',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => select(inbox, 'four-week-ask'),
  },
  {
    id: 'quarry',
    caption: 'Quarry tested a retry cap on the booking worker before Rowan looked.',
    holdMs: 1800,
    filter: 'open',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => select(inbox, 'quarry-retries'),
  },
  {
    id: 'words',
    caption: 'Rowan talks to Quarry the way they would talk to the team: Merge it.',
    holdMs: 1400,
    filter: 'open',
    handoffOpen: false,
    composer: 'Merge it',
    apply: stay,
  },
  {
    id: 'start',
    caption: 'Nothing runs until that word is in.',
    holdMs: 800,
    filter: 'open',
    handoffOpen: false,
    composer: 'Merge it',
    apply: (inbox) => startAgent(inbox, 'quarry-retries', 'Merge it'),
  },
  {
    id: 'step-tests',
    caption: 'Quarry runs the booking-worker tests.',
    holdMs: 1100,
    filter: 'open',
    handoffOpen: false,
    composer: 'Merge it',
    apply: (inbox) => advanceAgent(inbox, 'quarry-retries'),
  },
  {
    id: 'step-merge',
    caption: 'The pull request merges.',
    holdMs: 1100,
    filter: 'open',
    handoffOpen: false,
    composer: 'Merge it',
    apply: (inbox) => advanceAgent(inbox, 'quarry-retries'),
  },
  {
    id: 'step-build',
    caption: 'The module build is checked.',
    holdMs: 1100,
    filter: 'open',
    handoffOpen: false,
    composer: 'Merge it',
    apply: (inbox) => advanceAgent(inbox, 'quarry-retries'),
  },
  {
    id: 'result',
    caption: 'Merged. Thirty-six tests pass on main. Nothing else went out.',
    holdMs: 2000,
    filter: 'open',
    handoffOpen: false,
    composer: 'Merge it',
    apply: stay,
  },
  {
    id: 'hidden',
    caption: 'The rest is hidden, and each one says why.',
    holdMs: 2800,
    filter: 'hidden',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => select(inbox, 'ci-main'),
  },
  {
    id: 'days',
    caption: 'On a memo like Elena’s, day 1 was rewritten, day 3 lost a few words, and day 5 went out as drafted.',
    holdMs: 3000,
    filter: 'open',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => select(inbox, 'elena-memo'),
  },
  {
    id: 'pastry',
    caption: 'The Friday bun note is sorted for later. It is floor chat, not work.',
    holdMs: 1400,
    filter: 'later',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => select(inbox, 'pastry'),
  },
  {
    id: 'learn-move',
    caption: 'Rowan moves it to hidden. The desk learns that floor chat goes there.',
    holdMs: 2200,
    filter: 'hidden',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => moveTo(inbox, 'pastry', 'hidden'),
  },
  {
    id: 'handoff-open',
    caption: 'The slide goes to Leah the way it would go to an agent, with the draft and the full thread.',
    holdMs: 2000,
    filter: 'open',
    handoffOpen: true,
    composer: '',
    apply: (inbox) => select(inbox, 'kite-slide'),
  },
  {
    id: 'handoff-do',
    caption: 'Handed to Leah Okonkwo. Attached: the draft and the full thread. Nothing left this browser.',
    holdMs: 2400,
    filter: 'open',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => handOff(inbox, 'kite-slide'),
  },
  {
    id: 'end',
    caption: 'That’s the Thursday desk. Replay it, or take the keys yourself.',
    holdMs: 2000,
    filter: 'open',
    handoffOpen: false,
    composer: '',
    apply: (inbox) => select(inbox, 'four-week-ask'),
  },
]

export function inboxAtBeat(index: number): Inbox {
  const last = Math.max(0, Math.min(index, BEATS.length - 1))
  let inbox = initialInbox()
  for (let i = 0; i <= last; i++) inbox = BEATS[i].apply(inbox)
  return inbox
}
