import type { McqQuestion } from '../lib/types'
import Markdown from './Markdown'

type Props = {
  question: McqQuestion
  order: number[]
  choice: number | null
  reveal: boolean
  onChoose(index: number): void
}

export default function McqCard({ question, order, choice, reveal, onChoose }: Props) {
  const correct = choice === question.correct_index
  return (
    <article>
      <div className="text-lg font-medium"><Markdown>{question.prompt}</Markdown></div>
      <ul className="mt-5 grid gap-3">
        {order.map((index, place) => {
          const chosen = index === choice
          const isAnswer = reveal && index === question.correct_index
          const isWrongChoice = reveal && chosen && !correct
          const look = isAnswer
            ? 'border-pass bg-pass-soft'
            : isWrongChoice
              ? 'border-fail bg-fail-soft'
              : chosen
                ? 'border-accent bg-accent-soft'
                : 'border-line bg-surface'
          const badge = isAnswer
            ? 'bg-pass text-surface'
            : isWrongChoice
              ? 'bg-fail text-surface'
              : chosen
                ? 'bg-accent text-on-accent'
                : 'bg-bg text-muted'
          return (
            <li key={index}>
              <button
                className={`flex w-full items-start gap-4 rounded-xl border p-3.5 text-left ${look} ${reveal ? '' : 'hover:border-accent'}`}
                aria-pressed={chosen}
                disabled={reveal}
                onClick={() => onChoose(index)}
              >
                <span aria-hidden className={`grid size-7 shrink-0 place-items-center rounded-md text-sm font-bold ${badge}`}>
                  {'ABCD'[place]}
                </span>
                <span className="min-w-0 flex-1 pt-0.5">
                  <Markdown>{question.options[index]}</Markdown>
                  {isAnswer && <span className="mt-1 block text-sm font-semibold text-pass">Correct answer</span>}
                  {isWrongChoice && <span className="mt-1 block text-sm font-semibold text-fail">Your answer</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {reveal && (
        <div className={`mt-5 rounded-xl p-5 ${correct ? 'bg-pass-soft' : 'bg-fail-soft'}`}>
          <p role="status" aria-label="Result" className={`text-lg font-bold ${correct ? 'text-pass' : 'text-fail'}`}>
            {correct ? 'Correct' : choice === null ? 'Not answered' : 'Incorrect'}
          </p>
          {question.explanation && <div className="mt-1"><Markdown>{question.explanation}</Markdown></div>}
        </div>
      )}
    </article>
  )
}
