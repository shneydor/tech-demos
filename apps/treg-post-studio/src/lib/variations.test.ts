import { describe, expect, test } from 'bun:test'
import { EXAMPLE_DRAFT } from './example.ts'
import { fitsNetwork, NETWORKS, splitReddit, xLength, type NetworkId } from './networks.ts'
import { parseDraft, splitSentences } from './text.ts'
import { generateVariations, stripFillers, type VariationId } from './variations.ts'

const vary = (draft: string, id: VariationId, network: NetworkId = 'linkedin') =>
  generateVariations(draft, network).find((variation) => variation.id === id)!

describe('parsing', () => {
  test('keeps decimals, domains, and abbreviations inside a sentence', () => {
    expect(splitSentences('Costs fell 2.5 points. See example.com today. Ask Dr. Levi!')).toEqual([
      'Costs fell 2.5 points.',
      'See example.com today.',
      'Ask Dr. Levi!',
    ])
  })

  test('separates trailing hashtags but leaves inline ones', () => {
    expect(parseDraft('We love #bun. It is fast. #tools #dev')).toMatchObject({
      sentences: [{ text: 'We love #bun.' }, { text: 'It is fast.' }],
      hashtags: '#tools #dev',
    })
    expect(parseDraft('We love #bun').hashtags).toBe('')
  })
})

describe('variation rules', () => {
  test('are deterministic', () => {
    for (const { id } of NETWORKS) {
      expect(generateVariations(EXAMPLE_DRAFT, id)).toEqual(generateVariations(EXAMPLE_DRAFT, id))
    }
  })

  test('return four variations, or none for an empty draft', () => {
    expect(generateVariations(EXAMPLE_DRAFT, 'x').map(({ letter }) => letter)).toEqual(['A', 'B', 'C', 'D'])
    expect(generateVariations(' \n ', 'x')).toEqual([])
  })

  test('hook first moves the sentence with a number to its own opening line', () => {
    const { text } = vary('We changed our help page. Tickets fell by 40%. People noticed.', 'hook')
    expect(text).toBe('Tickets fell by 40%.\n\nWe changed our help page. People noticed.')
  })

  test('hook first keeps every sentence', () => {
    const { text } = vary(EXAMPLE_DRAFT, 'hook')
    for (const sentence of parseDraft(EXAMPLE_DRAFT).sentences) expect(text).toContain(sentence.text)
  })

  test('hook first does not open on a sentence that depends on the one before', () => {
    const { text } = vary('We rewrote the page last spring. It cut tickets by 40%.', 'hook')
    expect(text.startsWith('We rewrote')).toBe(true)
  })

  test('shorter cuts length and keeps the opening', () => {
    const { text } = vary(EXAMPLE_DRAFT, 'short')
    expect(text.length).toBeLessThan(EXAMPLE_DRAFT.length * 0.7)
    expect(text.startsWith('For a long time our support team answered')).toBe(true)
  })

  test('shorter does not flip a negation', () => {
    expect(stripFillers('It is not just a tool, it is really useful.').text).toBe(
      'It is not just a tool, it is useful.',
    )
  })

  test('question ending adds one question on its own line', () => {
    const { text } = vary('Our team wrote one page.', 'question')
    expect(text).toBe('Our team wrote one page.\n\nHow does your team handle this?')
  })

  test('question ending reuses a question that is already there', () => {
    const { text } = vary('We wrote one page. Would you?', 'question')
    expect(text).toBe('We wrote one page.\n\nWould you?')
  })

  test('question ending keeps hashtags last', () => {
    const { text } = vary('We shipped it. #news', 'question')
    expect(text).toBe('We shipped it.\n\nWhat would you want to see next?\n\n#news')
  })

  test('list format turns later sentences into bullets', () => {
    const { text } = vary('Three things helped. We wrote less. And we linked more.', 'list')
    expect(text).toBe('Three things helped.\n\n• We wrote less\n• We linked more')
    expect(vary('One. Two.', 'list', 'reddit').text).toBe('One.\n\n- Two')
  })

  test('list format splits an inline list', () => {
    const { text } = vary('The page has three parts: setup, billing, and errors.', 'list')
    expect(text).toBe('The page has three parts:\n\n• Setup\n• Billing\n• Errors')
  })

  test('Hebrew drafts get a Hebrew question', () => {
    expect(vary('כתבנו עמוד עזרה אחד.', 'question').text).toBe('כתבנו עמוד עזרה אחד.\n\nמה הייתם מוסיפים?')
  })
})

describe('network limits', () => {
  test('X counts links as 23 and emoji as 2', () => {
    expect(xLength('See https://example.com/a/very/long/path/indeed')).toBe(4 + 23)
    expect(xLength('Hi 👩‍👩‍👧')).toBe(5)
    expect(xLength('שלום')).toBe(4)
  })

  test('Reddit title is the first sentence', () => {
    expect(splitReddit('One line. And more.\n\nBody.')).toEqual({ title: 'One line.', body: 'And more.\n\nBody.' })
  })

  const drafts = {
    example: EXAMPLE_DRAFT,
    'many sentences': 'This sentence has a number 7 in it. '.repeat(1500),
    'one endless sentence': 'word '.repeat(9000),
    'one endless word': 'a'.repeat(45000),
    emoji: '🎉'.repeat(400),
    'long opening, short rest': `${'word '.repeat(80)}. Short. Also short. #tag`,
  }
  for (const [name, draft] of Object.entries(drafts)) {
    for (const { id } of NETWORKS) {
      test(`${name} fits ${id}`, () => {
        for (const variation of generateVariations(draft, id)) {
          expect(variation.text.trim()).not.toBe('')
          expect(fitsNetwork(id, variation.text)).toBe(true)
        }
      })
    }
  }

  test('trimming keeps the closing question', () => {
    const variation = vary(EXAMPLE_DRAFT, 'question', 'x')
    expect(variation.trimmed).toBe(true)
    expect(variation.text.endsWith('How does your team handle this?')).toBe(true)
  })
})
