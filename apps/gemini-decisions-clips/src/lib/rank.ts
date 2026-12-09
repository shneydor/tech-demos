export function meanYes(
  answers: Record<string, { noul: number }> | undefined,
  checks: { id: string }[],
): number | null {
  if (!answers || checks.length === 0) return null
  let sum = 0
  for (const check of checks) {
    const answer = answers[check.id]
    if (!answer || typeof answer.noul !== 'number' || !Number.isFinite(answer.noul)) return null
    sum += answer.noul
  }
  return sum / checks.length
}

export function rankClips<T>(items: readonly T[], scoreOf: (item: T) => number | null): T[] {
  return items
    .map((item, index) => ({ item, index, score: scoreOf(item) }))
    .sort((a, b) => {
      if (a.score == null && b.score == null) return a.index - b.index
      if (a.score == null) return 1
      if (b.score == null) return -1
      if (a.score !== b.score) return b.score - a.score
      return a.index - b.index
    })
    .map((row) => row.item)
}

export function formatProb(value: number): string {
  if (!Number.isFinite(value)) return '—'
  return value.toFixed(2)
}
