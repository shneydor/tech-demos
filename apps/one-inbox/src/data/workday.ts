export type Source = 'email' | 'slack' | 'github' | 'linear' | 'agent'

export type Bucket = 'needs' | 'worth' | 'later' | 'hidden' | 'done'

export type DraftStyle = 'letter' | 'slack' | 'slide' | 'fix' | 'note'

export type Earlier = { from: string; when: string; text: string }

export type SlideOption = { name: string; time: string; line: string }

export type Slide = {
  kicker: string
  title: string
  options: SlideOption[]
  footer: string
}

export type AgentStep = { doing: string; done: string }

export type AgentScript = {
  name: string
  suggestions: string[]
  merge: { steps: AgentStep[]; result: string }
  hold: { steps: AgentStep[]; result: string }
  fallback: string
}

export type LearningDay = {
  day: string
  note: string
  text: string
  marks?: string[]
}

export type HandoffTarget = { name: string; role: string; why: string }

export type Thread = {
  id: string
  source: Source
  bucket: Bucket
  kind: string
  kindLabel: string
  from: string
  role: string
  via: string
  title: string
  preview: string
  when: string
  earlier?: Earlier[]
  body: string
  draftLabel: string
  draftStyle: DraftStyle
  draft: string
  fixPoints?: string[]
  slide?: Slide
  agent?: AgentScript
  days?: LearningDay[]
  hiddenWhy?: string
  handoff?: HandoffTarget
}

const ELENA_DRAFT =
  'Elena — two options. A shared landing zone, open in two weeks, and a dedicated cell if you want identity to stay in your tenant. Neither locks the catalog to a single service. I’ll send the memo before noon, with one sentence you can read aloud on each option.'

export const THREADS: Thread[] = [
  {
    id: 'vellum-cutover',
    source: 'email',
    bucket: 'needs',
    kind: 'cutover',
    kindLabel: 'Cutover notes',
    from: 'Mara Ellison',
    role: 'Director of Platforms, Vellum Transit',
    via: 'Email · Vellum Transit',
    title: 'Keep bookings in cell North?',
    preview: 'The audit letter is still out. Can writes stay put for ten days?',
    when: '8:40',
    earlier: [
      {
        from: 'Rowan Hale',
        when: 'Yesterday',
        text: 'I’ll confirm the cell plan before your compliance lead asks.',
      },
    ],
    body: 'Rowan — we cut the passenger booking path over on Tuesday. Compliance will not sign a move of the writes until the audit letter lands, and that looks like ten days. Can Ashmere keep writes in cell North and run reads in both cells until then? I need a note I can forward today.',
    draftLabel: 'Reply in your words',
    draftStyle: 'letter',
    draft:
      'Mara — yes. Writes stay in cell North, and reads run in both cells for ten days from Tuesday. I’ll send your compliance lead the cutover note this afternoon. Rollback stays on the current cell the whole time.',
    handoff: {
      name: 'Wes Calder',
      role: 'Solutions architect',
      why: 'He drew the cell boundary for Vellum Transit.',
    },
  },
  {
    id: 'four-week-ask',
    source: 'slack',
    bucket: 'needs',
    kind: 'date-promise',
    kindLabel: 'Date promises',
    from: 'Noah Briggs',
    role: 'Solutions architect · #sa-floor',
    via: 'Slack · #sa-floor',
    title: 'Can we promise four weeks?',
    preview: 'Kite & Kiln’s sponsor wants a landing-zone date before the 3pm.',
    when: '9:05',
    body: 'Rowan, Kite & Kiln’s sponsor just asked me to promise a landing zone in four weeks. I don’t want to say yes on the 3pm. Their identity folks have missed two working sessions. What do I tell them?',
    draftLabel: 'Reply in the thread',
    draftStyle: 'slack',
    draft:
      'Don’t promise four weeks for the whole platform. The landing zone is two weeks if their identity team shows up on Monday. The catalog work behind it is six. Offer the landing-zone date, and put the catalog on a separate decision.',
    handoff: {
      name: 'Leah Okonkwo',
      role: 'Solutions architect',
      why: 'She is holding the Kite & Kiln account this week.',
    },
  },
  {
    id: 'quarry-retries',
    source: 'agent',
    bucket: 'needs',
    kind: 'agent-fix',
    kindLabel: 'Agent fixes',
    from: 'Quarry',
    role: 'Coding agent',
    via: 'GitHub · ashmerelabs/booking-worker #184',
    title: 'Cap retries on the booking worker',
    preview: 'A bad message pinned a consumer. The fix is tested. Merge it?',
    when: '9:20',
    body: 'The Vellum booking worker retried a poisoned message with no cap and pinned the consumer. I stopped the loop at five tries, parked the message, and added a test that feeds it a bad payload. Thirty-six tests pass on the branch. Merge it?',
    draftLabel: 'Fix tested before you look',
    draftStyle: 'fix',
    draft:
      'Retries stop at five. The message is parked, not dropped. A test covers the bad payload. Thirty-six tests passed on the branch before this reached you.',
    fixPoints: [
      'Retries stop at five',
      'The message is parked, not dropped',
      'A test covers the bad payload',
      'Thirty-six tests passed on the branch',
    ],
    agent: {
      name: 'Quarry',
      suggestions: ['Merge it', 'Leave it for Idris'],
      merge: {
        steps: [
          { doing: 'Running the booking-worker tests', done: 'Thirty-six tests passed' },
          { doing: 'Merging pull request 184', done: 'Merged pull request 184 into main' },
          { doing: 'Checking the module build', done: 'Module build is green' },
        ],
        result:
          'Merged. Thirty-six tests pass on main, and tonight’s publish of the booking worker includes the retry cap. Nothing else went out.',
      },
      hold: {
        steps: [
          { doing: 'Leaving the review with Idris Vale', done: 'Idris Vale still has the review' },
          { doing: 'Noting that you want a second look', done: 'A note is on the pull request' },
        ],
        result: 'Left in review. The branch is unchanged, and Idris has the request.',
      },
      fallback: 'Quarry can merge the pull request, or leave it for Idris. Say which one.',
    },
    handoff: {
      name: 'Idris Vale',
      role: 'Engineering lead',
      why: 'He reviews changes on the booking worker.',
    },
  },
  {
    id: 'kite-slide',
    source: 'linear',
    bucket: 'needs',
    kind: 'steering-slide',
    kindLabel: 'Steering slides',
    from: 'Camille Duarte',
    role: 'Engagement lead',
    via: 'Linear · KIT-214',
    title: 'Slide 6 is still the generic picture',
    preview: 'The Kite & Kiln board will ask about lock-in on Thursday.',
    when: '9:35',
    earlier: [
      {
        from: 'Camille Duarte',
        when: 'Monday',
        text: 'The steering deck is locked except slide 6.',
      },
    ],
    body: 'Assigned to you. The Kite & Kiln steering deck is ready except slide 6, which is still the generic landing-zone picture. Their board meets Thursday and will ask about lock-in. Can you put the real options on that slide?',
    draftLabel: 'Slide in the deck’s style',
    draftStyle: 'slide',
    draft:
      'Two ways in. A shared landing zone we can open in two weeks, and a dedicated cell if identity stays in their tenant. Neither option locks the catalog to one service.',
    slide: {
      kicker: 'Ashmere · Kite & Kiln steering',
      title: 'Two ways in',
      options: [
        {
          name: 'Shared landing zone',
          time: 'Two weeks',
          line: 'Open a cell they can use. Their catalog stays portable.',
        },
        {
          name: 'Dedicated cell',
          time: 'Six weeks',
          line: 'Identity stays in their tenant. More of their team has to show up.',
        },
      ],
      footer: 'Neither option locks the catalog to one service.',
    },
    handoff: {
      name: 'Leah Okonkwo',
      role: 'Solutions architect',
      why: 'She knows which catalog constraints Kite & Kiln will actually accept.',
    },
  },
  {
    id: 'elena-memo',
    source: 'email',
    bucket: 'needs',
    kind: 'options-memo',
    kindLabel: 'Options memos',
    from: 'Elena Voss',
    role: 'VP Product, Kite & Kiln',
    via: 'Email · Kite & Kiln',
    title: 'Options memo before Thursday’s steering',
    preview: 'The board will ask where they get locked in. She needs sentences, not a diagram.',
    when: '9:50',
    body: 'Rowan — the board will ask where we get locked in. I need the architecture options memo before Thursday’s steering, in language I can read aloud. Please don’t send a diagram without a sentence.',
    draftLabel: 'Reply in your words',
    draftStyle: 'letter',
    draft: ELENA_DRAFT,
    days: [
      {
        day: 'Day 1',
        note: 'You rewrote it',
        text: 'Dear Elena, thank you for writing. I would be glad to discuss architecture options ahead of Thursday’s steering. I can walk through several deployment patterns and their implications for long-term portability at your convenience.',
      },
      {
        day: 'Day 3',
        note: 'You changed a few words',
        text: 'Elena — happy to send the options before Thursday. A shared landing zone, or a dedicated cell if identity stays with you. I’ll keep each one to a sentence you can read aloud.',
        marks: ['happy to', 'before Thursday', 'with you'],
      },
      {
        day: 'Day 5',
        note: 'Sent as drafted',
        text: ELENA_DRAFT,
      },
    ],
    handoff: {
      name: 'Leah Okonkwo',
      role: 'Solutions architect',
      why: 'She can walk Elena through the memo if the steering runs long.',
    },
  },
  {
    id: 'pellucid-cover',
    source: 'slack',
    bucket: 'worth',
    kind: 'cover',
    kindLabel: 'Cover offers',
    from: 'Leah Okonkwo',
    role: 'Solutions architect · #sa-floor',
    via: 'Slack · #sa-floor',
    title: 'I can cover Pellucid',
    preview: 'Office hours moved. She’ll take the lab-network call if you’re in steering.',
    when: '10:10',
    body: 'Office hours moved to Thursday at 10. I’ll take the Pellucid Materials call if you’re in the Kite steering. Their ask is a private path into the lab network, nothing new.',
    draftLabel: 'Note back',
    draftStyle: 'slack',
    draft: 'Thanks. Take Pellucid. I’ll put the connectivity sketch in the thread before 9, and I’m in the Kite steering from 1.',
  },
  {
    id: 'quarry-linter',
    source: 'agent',
    bucket: 'worth',
    kind: 'tooling-bump',
    kindLabel: 'Tooling bumps',
    from: 'Quarry',
    role: 'Coding agent',
    via: 'GitHub · ashmerelabs/ref-arch',
    title: 'Linter bump is in review',
    preview: 'Diagram linter only. No behavior change. Quarry did not merge it.',
    when: '10:25',
    body: 'I bumped the diagram linter on the reference-architecture repo. No behavior change. I left the pull request in review and did not merge it.',
    draftLabel: 'Nothing to send',
    draftStyle: 'note',
    draft: 'No reply needed. The bump is in review, and the diagrams render the same.',
  },
  {
    id: 'idris-nit',
    source: 'github',
    bucket: 'worth',
    kind: 'review-nit',
    kindLabel: 'Review nits',
    from: 'Idris Vale',
    role: 'Engineering lead',
    via: 'GitHub · ashmerelabs/ref-arch #176',
    title: 'Call the cell North',
    preview: 'The diagram is fine. The customer note still uses a city name.',
    when: '11:00',
    body: 'The network diagram looks right. One naming nit: the customer note names a city. Call it cell North so it matches the diagram and the contract.',
    draftLabel: 'Reply on the pull request',
    draftStyle: 'letter',
    draft: 'Renamed in the customer note. The diagram already says cell North, and the note matches it now.',
  },
  {
    id: 'legend',
    source: 'linear',
    bucket: 'later',
    kind: 'legend',
    kindLabel: 'Legend cleanups',
    from: 'Camille Duarte',
    role: 'Engagement lead',
    via: 'Linear · ASH-88',
    title: 'Legend still says zone',
    preview: 'The reference legend and the new deck use different words. Nobody is waiting.',
    when: 'Yesterday',
    body: 'The reference-architecture legend still says zone where the new deck says cell. No customer is waiting on it.',
    draftLabel: 'Note for later',
    draftStyle: 'note',
    draft: 'I’ll swap the legend to cell when the deck is final, so we don’t rename it twice.',
  },
  {
    id: 'all-hands',
    source: 'email',
    bucket: 'later',
    kind: 'internal-fyi',
    kindLabel: 'Internal notes',
    from: 'People team',
    role: 'Ashmere Cloud',
    via: 'Email · Ashmere internal',
    title: 'All-hands in the stone room',
    preview: 'Thursday at 4. No prep from solutions architecture.',
    when: 'Yesterday',
    body: 'Thursday all-hands is in the stone room at 4. There’s no prep from solutions architecture.',
    draftLabel: 'No reply needed',
    draftStyle: 'note',
    draft: 'No reply. It’s on the calendar.',
  },
  {
    id: 'pastry',
    source: 'slack',
    bucket: 'later',
    kind: 'floor-social',
    kindLabel: 'Floor chat',
    from: 'Floor chat',
    role: '#general',
    via: 'Slack · #general',
    title: 'Friday bun sheet',
    preview: 'Pastry rotation is on the SA floor. Sign the sheet if you want cardamom buns.',
    when: 'Yesterday',
    body: 'Friday pastry rotation is on the SA floor. Sign the sheet if you want cardamom buns. No work in this one.',
    draftLabel: 'No reply needed',
    draftStyle: 'note',
    draft: 'No reply.',
  },
  {
    id: 'ci-main',
    source: 'github',
    bucket: 'hidden',
    kind: 'build-status',
    kindLabel: 'Build status',
    from: 'Module builds',
    role: 'ashmerelabs/landing-zone-modules',
    via: 'GitHub · landing-zone modules',
    title: 'CI passed on main',
    preview: 'Forty-one checks, all green. Nobody requested a review.',
    when: '7:10',
    body: 'The landing-zone modules pipeline passed on main. Forty-one checks are green. Nobody requested a review.',
    draftLabel: 'No reply needed',
    draftStyle: 'note',
    draft: 'No reply.',
    hiddenWhy: 'Build status. Nobody asked you for a decision.',
  },
  {
    id: 'marker',
    source: 'slack',
    bucket: 'hidden',
    kind: 'room-chat',
    kindLabel: 'Room chat',
    from: 'Floor chat',
    role: '#random',
    via: 'Slack · #random',
    title: 'Who has the good marker?',
    preview: 'The pale whiteboard marker dried out.',
    when: '8:05',
    body: 'Who has the good marker for the whiteboard? The pale one dried out.',
    draftLabel: 'No reply needed',
    draftStyle: 'note',
    draft: 'No reply.',
    hiddenWhy: 'No ask of you. The floor chat can stay in the room.',
  },
  {
    id: 'receipt',
    source: 'email',
    bucket: 'hidden',
    kind: 'receipt',
    kindLabel: 'Receipts',
    from: 'Copperline Supplies',
    role: 'Orders',
    via: 'Email · Copperline Supplies',
    title: 'Notebook stock, paid',
    preview: 'A closed order for notebook stock. Nothing to answer.',
    when: '8:15',
    body: 'Receipt for notebook stock. The order is paid and closed.',
    draftLabel: 'No reply needed',
    draftStyle: 'note',
    draft: 'No reply.',
    hiddenWhy: 'A receipt. No reply moves the work.',
  },
  {
    id: 'font-chore',
    source: 'linear',
    bucket: 'hidden',
    kind: 'template-chore',
    kindLabel: 'Template chores',
    from: 'Template chores',
    role: 'Ashmere design system',
    via: 'Linear · ASH-91',
    title: 'Bump the diagram font',
    preview: 'The template font is a point under the deck. No customer uses it this week.',
    when: 'Monday',
    body: 'The diagram template font is one point under the deck. No customer deck uses it this week.',
    draftLabel: 'No reply needed',
    draftStyle: 'note',
    draft: 'No reply.',
    hiddenWhy: 'A chore with no customer impact this week.',
  },
]

export function threadById(id: string): Thread {
  const found = THREADS.find((thread) => thread.id === id)
  if (!found) throw new Error(`Unknown thread ${id}`)
  return found
}
