import type { Style } from './catalog.ts'

/**
 * The supplied catalog has `why_it_works: null` for every style. These lines are
 * Hook Lab's own reading, and the page labels them that way so they are not
 * mistaken for William Salim's words.
 */
const NOTES: Record<number, string> = {
  1: 'A visible start and end let the reader size the change before reading on.',
  2: 'Admitting a real cost makes the lesson easier to trust.',
  3: 'A single moment gives the reader a scene to step into.',
  4: 'Disagreeing with a default makes people check their own position.',
  5: 'It names something the reader does not know yet, and the post answers it.',
  6: 'A specific figure can be checked, so it carries more weight than an adjective.',
  7: 'Time spent on the work tells the reader why you are worth hearing.',
  8: 'The reader knows they will leave with steps they can follow.',
  9: 'A count tells the reader how long the post is and makes it easy to skim.',
  10: 'A direct order interrupts scrolling, which is also why it can read as bait.',
  11: 'It points at the part of the work that usually gets left out.',
  12: 'Two options side by side make the difference easy to judge.',
  13: 'A real question gets the reader answering before they decide to scroll.',
  14: 'A prediction invites people to agree or argue, and can be checked later.',
  15: 'Readers rarely see how the work got done, so showing it holds attention.',
  16: 'Advice aimed at yourself teaches without lecturing the reader.',
  17: 'Readers recognise their own situation and keep going.',
  18: 'A respected source lends weight to the point before you argue it.',
  19: 'It is short enough to be read before anyone decides to skip it.',
}

export function whyItWorks(style: Style): string {
  return style.why_it_works ?? NOTES[style.style]
}
