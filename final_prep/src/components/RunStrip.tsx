import type { Outcome } from '../lib/progress'

const LOOK: Record<Outcome, string> = { pass: 'bg-pass', partial: 'pip-partial', fail: 'bg-fail', todo: 'bg-todo' }
const WORDS: [Outcome, string][] = [
  ['pass', 'correct'],
  ['partial', 'partly correct'],
  ['fail', 'wrong'],
  ['todo', 'not answered'],
]

/** One mark per question, like the summary line of a test run. */
export default function RunStrip({ results, current, tall }: { results: Outcome[]; current?: number; tall?: boolean }) {
  const label = WORDS.map(([o, words]) => [results.filter((r) => r === o).length, words] as const)
    .filter(([n]) => n > 0)
    .map(([n, words]) => `${n} ${words}`)
    .join(', ')
  return (
    <span role="img" aria-label={label} className={`flex ${results.length > 40 ? 'gap-px' : 'gap-1'} ${tall ? 'h-4' : 'h-2.5'}`}>
      {results.map((r, i) => (
        <span
          key={i}
          className={`min-w-0 flex-1 rounded-[3px] ${LOOK[r]} ${i === current ? 'outline-2 outline-offset-1 outline-accent' : ''}`}
        />
      ))}
    </span>
  )
}
