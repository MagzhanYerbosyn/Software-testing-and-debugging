import { useId, useState } from 'react'
import { possiblePoints } from '../lib/quiz'
import type { OpenQuestion } from '../lib/types'
import Markdown from './Markdown'

type Props = {
  question: OpenQuestion
  text: string
  reveal: boolean
  score: number | null
  onText(text: string): void
  onReveal(): void
  onScore(points: number): void
  /** The mock exam reveals every answer at once, so it hides this button. */
  canReveal?: boolean
}

export default function OpenCard({ question, text, reveal, score, onText, onReveal, onScore, canReveal = true }: Props) {
  const [points, setPoints] = useState<Record<string, number>>({})
  const name = useId()
  const possible = possiblePoints(question)
  const total = question.parts.reduce((sum, p) => sum + (points[p.label] ?? 0), 0)

  return (
    <article>
      <div className="text-lg"><Markdown>{question.prompt}</Markdown></div>

      {/* While scoring, your own text comes first so it can be compared with each model answer. */}
      {reveal && (
        <div className="mt-5">
          <p className="font-semibold">Your answer</p>
          <p className="panel mt-2 p-4 whitespace-pre-wrap [overflow-wrap:anywhere]">{text.trim() || <span className="text-muted">Left blank</span>}</p>
        </div>
      )}

      {question.parts.map((part) => (
        <section key={part.label} className="mt-5">
          <Markdown>{`**(${part.label})** ${part.prompt} [${part.points} ${part.points === 1 ? 'point' : 'points'}]`}</Markdown>
          {reveal && (
            <div className="panel mt-3 p-5">
              <p className="mb-2 text-sm font-semibold text-accent">Model answer</p>
              <Markdown>{part.answer}</Markdown>
              {score === null && (
                <fieldset className="mt-5 border-t border-line pt-4">
                  <legend className="float-left mb-2 w-full font-semibold">Points for part ({part.label})</legend>
                  <div className="clear-both flex flex-wrap gap-2">
                    {Array.from({ length: part.points + 1 }, (_, n) => (
                      <label
                        key={n}
                        className="grid size-11 cursor-pointer place-items-center rounded-lg border border-line font-semibold tabular-nums hover:border-accent has-checked:border-accent has-checked:bg-accent has-checked:text-on-accent has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent"
                      >
                        <input
                          type="radio"
                          className="sr-only"
                          name={`${name}-${part.label}`}
                          value={n}
                          checked={(points[part.label] ?? 0) === n}
                          onChange={() => setPoints({ ...points, [part.label]: n })}
                        />
                        {n}
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
            </div>
          )}
        </section>
      ))}

      {!reveal && (
        <label className="mt-6 block font-semibold">
          Your answer
          <textarea
            rows={9}
            className="mt-2 block w-full resize-y rounded-xl border border-muted bg-surface p-4 leading-relaxed font-normal"
            value={text}
            onChange={(e) => onText(e.target.value)}
          />
        </label>
      )}
      {!reveal && canReveal && <button className="btn btn-primary mt-4" onClick={onReveal}>Show model answer</button>}
      {reveal && score === null && (
        <div className="mt-5 flex items-center gap-4">
          <button className="btn btn-primary" onClick={() => onScore(total)}>Save score</button>
          <span className="tabular-nums text-muted">{total} of {possible}</span>
        </div>
      )}
      {score !== null && (
        <p role="status" aria-label="Result" className="mt-5 rounded-xl bg-accent-soft p-4 font-semibold">You gave yourself {score} of {possible}</p>
      )}
    </article>
  )
}
