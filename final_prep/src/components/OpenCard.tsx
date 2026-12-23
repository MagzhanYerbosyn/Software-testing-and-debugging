import { useState } from 'react'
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
  const total = question.parts.reduce((sum, p) => sum + (points[p.label] ?? 0), 0)

  return (
    <article className="question">
      <Markdown>{question.prompt}</Markdown>
      {question.parts.map((part) => (
        <section key={part.label} className="part">
          <Markdown>{`**(${part.label})** ${part.prompt} [${part.points} ${part.points === 1 ? 'point' : 'points'}]`}</Markdown>
          {reveal && (
            <div className="model-answer">
              <p className="eyebrow">Model answer</p>
              <Markdown>{part.answer}</Markdown>
              {score === null && (
                <label className="score">
                  Points for part ({part.label})
                  <select
                    value={points[part.label] ?? 0}
                    onChange={(e) => setPoints({ ...points, [part.label]: Number(e.target.value) })}
                  >
                    {Array.from({ length: part.points + 1 }, (_, n) => <option key={n}>{n}</option>)}
                  </select>
                </label>
              )}
            </div>
          )}
        </section>
      ))}
      <label className="answer">
        Your answer
        <textarea rows={8} value={text} readOnly={reveal} onChange={(e) => onText(e.target.value)} />
      </label>
      {!reveal && canReveal && <button className="primary" onClick={onReveal}>Show model answer</button>}
      {reveal && score === null && <button className="primary" onClick={() => onScore(total)}>Save score</button>}
      {score !== null && <p role="status" aria-label="Result"><strong>You gave yourself {score} of {possiblePoints(question)}</strong></p>}
    </article>
  )
}
