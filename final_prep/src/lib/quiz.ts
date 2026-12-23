import type { McqQuestion, Question } from './types'

type Rng = () => number

/** Fisher-Yates on a copy. */
export function shuffle<T>(items: T[], rng: Rng = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** Original option indexes in the order they are shown. */
export function optionOrder(q: McqQuestion, rng?: Rng): number[] {
  return shuffle(q.options.map((_, i) => i), rng)
}

export function possiblePoints(q: Question): number {
  return q.kind === 'mcq' ? 1 : q.parts.reduce((sum, p) => sum + p.points, 0)
}
