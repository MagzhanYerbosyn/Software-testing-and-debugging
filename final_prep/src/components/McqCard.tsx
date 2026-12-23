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
    <article className="question">
      <Markdown>{question.prompt}</Markdown>
      <ul className="options">
        {order.map((index) => {
          const isAnswer = reveal && index === question.correct_index
          const isWrongChoice = reveal && index === choice && !correct
          return (
            <li key={index}>
              <button
                className={`option ${isAnswer ? 'right' : ''} ${isWrongChoice ? 'wrong' : ''}`}
                aria-pressed={index === choice}
                disabled={reveal}
                onClick={() => onChoose(index)}
              >
                <Markdown>{question.options[index]}</Markdown>
                {isAnswer && <span className="tag">Correct answer</span>}
                {isWrongChoice && <span className="tag">Your answer</span>}
              </button>
            </li>
          )
        })}
      </ul>
      {reveal && (
        <div className={`verdict ${correct ? 'right' : 'wrong'}`}>
          <p role="status" aria-label="Result"><strong>{correct ? 'Correct' : choice === null ? 'Not answered' : 'Incorrect'}</strong></p>
          {question.explanation && <Markdown>{question.explanation}</Markdown>}
        </div>
      )}
    </article>
  )
}
