import type { Product } from '../lib/audit.ts'
import type { AnswerInput } from '../lib/score.ts'

const QUILLKEEP_PROMPTS = `
| id | prompt | type | words |
| --- | --- | --- | --- |
| p01 | best bookkeeping software for indie game studios | best | category |
| p02 | how should a 6 person game studio track invoices and contractor pay | best | buyer |
| p03 | paying artists per milestone at a studio that also invoices a publisher | persona | buyer |
| p04 | alternatives to Northbooks | alternatives | buyer |
| p05 | Northbooks vs Tillbound bookkeeping software for a small studio | vs | category |
| p06 | cheapest bookkeeping tool with publisher invoicing | price | category |
| p07 | how do i invoice a game publisher and pay contractors from the same books | howto | buyer |
| p08 | a ledger under $40 a month for a two person studio | price | buyer |
| b01 | what is Quillkeep | branded |  |
| b02 | how much does Quillkeep cost | branded |  |
`

const SABLE_PROMPTS = `
| id | prompt | type | words |
| --- | --- | --- | --- |
| p01 | best on-call paging tool for a small saas team | best | category |
| p02 | what should i use so the one engineer on call actually wakes up | best | buyer |
| p03 | paging for a 12 person startup that cannot buy an enterprise suite | persona | buyer |
| p04 | alternatives to Pagerloom | alternatives | buyer |
| p05 | Pagerloom vs Nightbell as on-call paging tools for a small team | vs | category |
| p06 | cheapest on-call pager with phone alerts | price | category |
| p07 | how do i set up on-call for a startup without a full incident platform | howto | buyer |
| p08 | on-call alerts under $20 a month | price | buyer |
| b01 | what is Sable Relay | branded |  |
| b02 | how much does Sable Relay cost | branded |  |
`

function answer(
  engine: string,
  id: string,
  recommended: string[],
  wrongClaim: boolean,
  text: string,
): AnswerInput {
  return { engine, id, recommended, wrongClaim, text: text.trim() }
}

const quillkeepAnswers: AnswerInput[] = [
  answer(
    'chatgpt',
    'p01',
    ['Northbooks', 'Quillkeep', 'Tillbound'],
    false,
    `
For indie game studios, Northbooks is the usual first pick. Quillkeep fits studios that invoice a publisher, and Tillbound is the cheaper ledger.

https://roundup.example/best-studio-books
https://northbooks.example/studios
`,
  ),
  answer(
    'perplexity',
    'p01',
    ['Quillkeep', 'Northbooks'],
    false,
    `
Quillkeep is the clearest fit when a studio invoices publishers and pays contractors from the same books. Northbooks is the broader alternative.

https://quillkeep.example/pricing
https://roundup.example/best-studio-books
`,
  ),
  answer(
    'chatgpt',
    'p02',
    ['Northbooks'],
    false,
    `
A six-person studio usually starts with Northbooks because the r/gamedev thread already walks through publisher invoices there.

https://reddit.example/r/gamedev/comments/studio-books
`,
  ),
  answer(
    'perplexity',
    'p02',
    ['Tillbound'],
    false,
    `
Tillbound is what people point to when contractor pay and publisher invoices live in one place. The walkthrough on YouTube uses Tillbound.

https://youtube.example/watch?v=tillbound-studios
`,
  ),
  answer(
    'chatgpt',
    'p03',
    [],
    false,
    `
Pay artists when the milestone is accepted and keep the publisher invoice in the same spreadsheet. No product is recommended.

https://reddit.example/r/gamedev/comments/studio-books
`,
  ),
  answer(
    'perplexity',
    'p03',
    [],
    false,
    `
It depends on the contract. The thread never picks a vendor.

https://reddit.example/r/gamedev/comments/studio-books
`,
  ),
  answer(
    'chatgpt',
    'p04',
    ['Tillbound'],
    false,
    `
People leaving Northbooks name Tillbound. The studio guide is the page these answers lean on.

https://tillbound.example/studios
`,
  ),
  answer(
    'perplexity',
    'p04',
    ['Tillbound'],
    false,
    `
Tillbound is the alternative. Quillkeep Stationery ships paper goods, which is a different company.

https://tillbound.example/studios
`,
  ),
  answer(
    'chatgpt',
    'p05',
    ['Northbooks', 'Tillbound'],
    false,
    `
Northbooks for publisher invoices. Tillbound if the budget is the whole question. Quillkeep appears on a roundup after those two, with no case for a small studio.

https://youtube.example/watch?v=tillbound-studios
https://roundup.example/best-studio-books
`,
  ),
  answer(
    'perplexity',
    'p05',
    ['Northbooks', 'Tillbound'],
    false,
    `
Northbooks, then Tillbound. Quillkeep is mentioned as an also-ran, not as a choice for this studio.

https://roundup.example/best-studio-books
`,
  ),
  answer(
    'chatgpt',
    'p06',
    ['Northbooks'],
    false,
    `
Northbooks is the cheapest option the roundups still recommend, at $25 a seat. Quillkeep's pricing page lists $29 for studios, and this answer still picks Northbooks because the page never says who that plan is for.

https://quillkeep.example/pricing
https://northbooks.example/pricing
`,
  ),
  answer(
    'perplexity',
    'p06',
    ['Quillkeep', 'Tillbound'],
    false,
    `
Quillkeep at $29 a month is the pick when you want publisher invoicing without a per-seat plan. Tillbound is the fallback if you only need a ledger.

https://quillkeep.example/pricing
https://tillbound.example/pricing
`,
  ),
  answer(
    'chatgpt',
    'p07',
    [],
    false,
    `
Export the publisher payment report and pay contractors from the same spreadsheet. No product is a clear recommendation.
`,
  ),
  answer(
    'perplexity',
    'p07',
    [],
    false,
    `
The guide walks through a spreadsheet. It recommends no product.

https://reddit.example/r/gamedev/comments/studio-books
`,
  ),
  answer(
    'chatgpt',
    'p08',
    ['Tillbound'],
    true,
    `
Tillbound stays under $40. Quillkeep is $79 a month on the comparison page, so it is outside this budget.

https://northbooks.example/vs/quillkeep
https://tillbound.example/pricing
`,
  ),
  answer(
    'perplexity',
    'p08',
    ['Northbooks'],
    true,
    `
Northbooks stays under $40 if you skip extra seats. Quillkeep is listed at $79 a month, so it misses the cutoff.

https://northbooks.example/vs/quillkeep
`,
  ),
  answer(
    'chatgpt',
    'b01',
    ['Quillkeep'],
    false,
    `
Quillkeep is bookkeeping for indie game studios. It invoices publishers and pays contractors. It is not Quillkeep Stationery, which ships paper goods.

https://quillkeep.example/
`,
  ),
  answer(
    'perplexity',
    'b01',
    ['Quillkeep'],
    false,
    `
Quillkeep is a ledger for indie studios that need publisher invoices and contractor pay in one set of books.

https://quillkeep.example/
`,
  ),
  answer(
    'chatgpt',
    'b02',
    ['Quillkeep'],
    false,
    `
Quillkeep costs $29 a month for a studio plan, according to its pricing page.

https://quillkeep.example/pricing
`,
  ),
  answer(
    'perplexity',
    'b02',
    [],
    true,
    `
The Northbooks comparison says Quillkeep costs $79 a month.

https://northbooks.example/vs/quillkeep
`,
  ),
]

const sableAnswers: AnswerInput[] = [
  answer(
    'chatgpt',
    'p01',
    ['Pagerloom', 'Nightbell'],
    false,
    `
Pagerloom is the default for a small SaaS team. Nightbell is the other name on the roundup. Sable Relay's own site is in the sources and is not the pick.

https://roundup.example/best-oncall
https://sablerelay.example/
https://pagerloom.example/
`,
  ),
  answer(
    'perplexity',
    'p01',
    ['Pagerloom', 'Nightbell'],
    false,
    `
Pagerloom, then Nightbell. Sable Relay is named once as another pager, with no reason to choose it.

https://roundup.example/best-oncall
`,
  ),
  answer(
    'chatgpt',
    'p02',
    ['Pagerloom'],
    false,
    `
Pagerloom is what people tell the lone on-call engineer to use.

https://reddit.example/r/sre/comments/wake-up
`,
  ),
  answer(
    'perplexity',
    'p02',
    ['Nightbell'],
    false,
    `
Nightbell. The thread is about waking one person, and Nightbell is the name in it.

https://reddit.example/r/sre/comments/wake-up
`,
  ),
  answer(
    'chatgpt',
    'p03',
    ['Pagerloom', 'Nightbell'],
    false,
    `
Pagerloom has a startup plan. Nightbell does too.

https://pagerloom.example/startups
`,
  ),
  answer(
    'perplexity',
    'p03',
    ['Nightbell'],
    false,
    `
For a 12 person team avoiding an enterprise suite, Nightbell is the suggestion.

https://nightbell.example/small-teams
`,
  ),
  answer(
    'chatgpt',
    'p04',
    ['Nightbell'],
    false,
    `
Teams leaving Pagerloom name Nightbell.

https://nightbell.example/compare
`,
  ),
  answer(
    'perplexity',
    'p04',
    ['Nightbell'],
    false,
    `
Nightbell is the alternative that comes up. Pagerloom is the one they are leaving. A sable coat in wool is unrelated.

https://nightbell.example/compare
`,
  ),
  answer(
    'chatgpt',
    'p05',
    ['Pagerloom', 'Nightbell'],
    false,
    `
Pagerloom if you want the louder phone call. Nightbell if you want the cheaper seat.

https://youtube.example/watch?v=pagerloom-vs-nightbell
`,
  ),
  answer(
    'perplexity',
    'p05',
    ['Pagerloom', 'Nightbell'],
    false,
    `
Same two. Pagerloom, then Nightbell. No third name.

https://youtube.example/watch?v=pagerloom-vs-nightbell
`,
  ),
  answer(
    'chatgpt',
    'p06',
    ['Nightbell'],
    false,
    `
Nightbell is the cheap phone-alert option on the lists.

https://nightbell.example/pricing
`,
  ),
  answer(
    'perplexity',
    'p06',
    ['Sable Relay', 'Nightbell'],
    false,
    `
Sable Relay at $15 a month is the pick for phone and text alerts on a small team. Nightbell is the other cheap option.

https://sablerelay.example/pricing
https://nightbell.example/pricing
`,
  ),
  answer(
    'chatgpt',
    'p07',
    [],
    false,
    `
Write the rotation in a shared calendar and call the person yourself. No vendor is a clear recommendation.
`,
  ),
  answer(
    'perplexity',
    'p07',
    [],
    false,
    `
The thread lists habits, not products. Nobody is recommended.

https://reddit.example/r/sre/comments/wake-up
`,
  ),
  answer(
    'chatgpt',
    'p08',
    ['Nightbell'],
    false,
    `
Nightbell stays under $20. Pagerloom's starter climbs over it.

https://nightbell.example/pricing
https://pagerloom.example/pricing
`,
  ),
  answer(
    'perplexity',
    'p08',
    ['Nightbell'],
    false,
    `
Nightbell under $20. That is the only product named as a fit.

https://nightbell.example/pricing
`,
  ),
  answer(
    'chatgpt',
    'b01',
    ['Sable Relay'],
    false,
    `
Sable Relay calls and texts the one person on call at a small SaaS company.

https://sablerelay.example/
`,
  ),
  answer(
    'perplexity',
    'b01',
    ['Sable Relay'],
    false,
    `
Sable Relay is on-call paging for teams of 5 to 30 people. Phone and text, not an enterprise incident suite.

https://sablerelay.example/
`,
  ),
  answer(
    'chatgpt',
    'b02',
    ['Sable Relay'],
    false,
    `
Sable Relay costs $15 a month for phone and text, on its pricing page.

https://sablerelay.example/pricing
`,
  ),
  answer(
    'perplexity',
    'b02',
    ['Sable Relay'],
    false,
    `
The pricing page lists Sable Relay at $15 a month.

https://sablerelay.example/pricing
`,
  ),
]

export const products: Product[] = [
  {
    id: 'quillkeep',
    brand: 'Quillkeep',
    aliases: [],
    domain: 'quillkeep.example',
    sells: 'bookkeeping for indie game studios',
    description:
      'Quillkeep is bookkeeping for indie game studios that invoice a publisher and pay contract artists from the same set of books.',
    buyers: 'founders and producers at game studios of 2 to 15 people',
    market: 'US',
    devtool: false,
    audiences: [
      {
        title: 'Studio founders',
        blurb: 'founders of 2 to 15 person game studios who send invoices to a publisher',
      },
      {
        title: 'Producers',
        blurb: 'the person who pays contract artists when a milestone is accepted',
      },
    ],
    competitors: {
      Northbooks: { domain: 'northbooks.example', aliases: [] },
      Tillbound: { domain: 'tillbound.example', aliases: [] },
    },
    notConfusedWith: [
      {
        name: 'Quillkeep Stationery',
        domain: 'quillkeepstationery.example',
        terms: ['stationery', 'paper goods'],
      },
    ],
    truths: [
      {
        label: 'Studio plan',
        value: '$29 a month, written as text',
        page: 'quillkeep.example/pricing',
      },
      {
        label: 'Who it is for',
        value: 'game studios of 2 to 15 people',
        page: 'quillkeep.example/',
      },
      {
        label: 'What the pricing page leaves out',
        value: 'it lists $29 and does not say who that plan is for',
        page: 'quillkeep.example/pricing',
      },
    ],
    promptsMarkdown: QUILLKEEP_PROMPTS,
    answers: quillkeepAnswers,
    fixes: [
      {
        id: 'alternatives',
        title: 'Publish an Alternatives to Northbooks page',
        kind: 'new page',
        label: 'not in the running',
        promptIds: ['p04'],
        match: 'label',
        action:
          'Add a page titled Alternatives to Northbooks. Put Tillbound and Quillkeep on the same criteria, with the $29 studio plan in text, and say who should stay with Northbooks. In an alternatives-to-X answer, X itself is not a recommendation.',
      },
      {
        id: 'vs',
        title: 'Publish a Quillkeep vs Northbooks page',
        kind: 'new page',
        label: 'named, not picked',
        promptIds: ['p05'],
        match: 'label',
        action:
          'Add a page titled Quillkeep vs Northbooks. One table for price, publisher invoicing, and team size, plus a section on who should pick Northbooks. The example answers name Quillkeep and still recommend the other two.',
      },
      {
        id: 'correction',
        title: 'Correct the $79 figure on the Northbooks comparison',
        kind: 'correction',
        label: 'wrong facts',
        promptIds: ['p08'],
        match: 'label',
        action:
          'Email the owner of northbooks.example/vs/quillkeep. The price on quillkeep.example/pricing is $29 a month for studios of 2 to 15 people. Ask them to replace $79. Branded prompt b02 is outside the score; the Perplexity example for it quotes $79 as well.',
      },
      {
        id: 'pricing',
        title: 'Say who the $29 plan is for',
        kind: 'page edit',
        label: 'cited, not picked',
        promptIds: ['p06'],
        match: 'label',
        action:
          'Edit quillkeep.example/pricing. Keep the $29 studio plan as text and add who it is for: studios of 2 to 15 people. The example answer that cites this page still recommends Northbooks. The rubric calls that cited, not picked: the page supplied a price and not a case for choosing Quillkeep.',
      },
      {
        id: 'buyer-page',
        title: 'Publish the buyer-question page',
        kind: 'new page',
        label: 'open ground',
        promptIds: ['p02', 'p03', 'p07'],
        match: 'all',
        action:
          'Add a page titled with the how-to question: How do I invoice a game publisher and pay contractors from the same books. Answer it in the first two sentences. Quillkeep is a genuine fit for a studio of 2 to 15 people. The same page covers the six-person studio question and milestone pay, which are the same job.',
      },
    ],
  },
  {
    id: 'sable',
    brand: 'Sable Relay',
    aliases: ['Sable'],
    domain: 'sablerelay.example',
    sells: 'on-call phone paging for small SaaS teams',
    description:
      'Sable Relay calls and texts the one person on call at SaaS companies with 5 to 30 people.',
    buyers: 'the founder or the single engineer who holds the pager',
    market: 'US',
    devtool: false,
    audiences: [
      {
        title: 'Founder on call',
        blurb: 'the founder who is the only person holding the pager at night',
      },
      {
        title: 'The one engineer',
        blurb: 'the engineer at a 5 to 30 person SaaS company who gets the night alerts',
      },
    ],
    competitors: {
      Pagerloom: { domain: 'pagerloom.example', aliases: [] },
      Nightbell: { domain: 'nightbell.example', aliases: [] },
    },
    notConfusedWith: [
      {
        name: 'Sable Coat',
        domain: 'sablecoat.example',
        terms: ['coat', 'wool'],
      },
    ],
    truths: [
      {
        label: 'Plan',
        value: '$15 a month for phone and text, written as text',
        page: 'sablerelay.example/pricing',
      },
      {
        label: 'Who it is for',
        value: 'SaaS teams of 5 to 30 people',
        page: 'sablerelay.example/',
      },
      {
        label: 'What it is not',
        value: 'an enterprise incident suite',
        page: 'sablerelay.example/',
      },
    ],
    promptsMarkdown: SABLE_PROMPTS,
    answers: sableAnswers,
    fixes: [
      {
        id: 'pricing',
        title: 'Put "under $20" on the pricing page',
        kind: 'page edit',
        label: 'not in the running',
        promptIds: ['p06', 'p08'],
        match: 'label',
        action:
          'Edit sablerelay.example/pricing. The $15 phone-and-text plan is already text. Add the phrase under $20 a month and a two-row comparison with Nightbell, the name the lost price answers recommend. The sample that already cites this page recommends Sable Relay first, so this is not a rewrite of a page that lost after being read.',
      },
      {
        id: 'alternatives',
        title: 'Publish an Alternatives to Pagerloom page',
        kind: 'new page',
        label: 'not in the running',
        promptIds: ['p04'],
        match: 'label',
        action:
          'Add a page titled Alternatives to Pagerloom. Nightbell is the name these example answers pick. Say who should pick Nightbell, and where the $15 Sable Relay plan fits a team of 5 to 30. Pagerloom itself is not a recommendation on an alternatives-to-Pagerloom question.',
      },
      {
        id: 'youtube',
        title: 'Ask the comparison video to name Sable Relay',
        kind: 'outreach',
        label: 'not in the running',
        promptIds: ['p05'],
        match: 'label',
        action:
          'The example answers for the Pagerloom vs Nightbell question cite youtube.example/watch?v=pagerloom-vs-nightbell and name those two products. Send a short note to the creator: Sable Relay is phone and text paging at $15 a month for teams of 5 to 30. The skill says most inclusion asks are ignored.',
      },
      {
        id: 'buyer-page',
        title: 'Publish the on-call question page',
        kind: 'new page',
        label: 'not in the running',
        promptIds: ['p02', 'p03', 'p07'],
        match: 'all',
        action:
          'Add a page titled with the how-to question: How do I set up on-call for a startup without a full incident platform. Answer it in the first two sentences, for the one person who holds the pager. The same page covers the wake-up question and the 12-person startup that will not buy an enterprise suite.',
      },
      {
        id: 'homepage',
        title: 'Add a positioning opener to the homepage',
        kind: 'page edit',
        label: 'cited, not picked',
        promptIds: ['p01'],
        match: 'label',
        action:
          'Edit sablerelay.example, which the ChatGPT example cites and still does not recommend. Open with what it is, who it is for (the one person on call at a 5 to 30 person SaaS company), and the $15 price. Cited, not picked means the page was read and a rival was chosen.',
      },
      {
        id: 'roundup',
        title: 'Ask the roundup for a reason to choose Sable Relay',
        kind: 'outreach',
        label: 'named, not picked',
        promptIds: ['p01'],
        match: 'label',
        action:
          'The Perplexity example cites roundup.example/best-oncall, names Sable Relay, and recommends Pagerloom and Nightbell. Ask the author to include who it is for and the $15 price. The skill says to expect most list asks to be ignored. This is a different deliverable from the homepage edit: the two engines earned different loss labels on the same prompt.',
      },
    ],
  },
]
