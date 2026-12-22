export type DiffState = 'kept' | 'changed' | 'blank'
export type DiffRun = { text: string; state: DiffState }

function words(text: string): string[] {
  return text.match(/\[[^\]]+\]\S*|\S+/g) ?? []
}

function normalise(word: string): string {
  const bare = word.toLowerCase().replace(/^[^\p{L}\p{N}$€£~[]+|[^\p{L}\p{N}%\]]+$/gu, '')
  return bare || word
}

function toRuns(tokens: string[], kept: boolean[]): DiffRun[] {
  const runs: DiffRun[] = []
  tokens.forEach((token, i) => {
    const state: DiffState = kept[i] ? 'kept' : token.startsWith('[') ? 'blank' : 'changed'
    const last = runs.at(-1)
    if (last && last.state === state && state !== 'blank') last.text += ` ${token}`
    else runs.push({ text: token, state })
  })
  return runs
}

/** Word-level diff on the longest common subsequence, ignoring case and edge punctuation. */
export function diffWords(before: string, after: string): { before: DiffRun[]; after: DiffRun[] } {
  const a = words(before)
  const b = words(after)
  const x = a.map(normalise)
  const y = b.map(normalise)
  const table = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] =
        x[i] === y[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }
  const keptA = new Array<boolean>(a.length).fill(false)
  const keptB = new Array<boolean>(b.length).fill(false)
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (x[i] === y[j]) {
      keptA[i] = true
      keptB[j] = true
      i += 1
      j += 1
    } else if (table[i + 1][j] >= table[i][j + 1]) i += 1
    else j += 1
  }
  return { before: toRuns(a, keptA), after: toRuns(b, keptB) }
}
