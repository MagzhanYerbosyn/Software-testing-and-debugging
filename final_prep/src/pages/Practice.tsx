import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import McqCard from '../components/McqCard'
import OpenCard from '../components/OpenCard'
import SaveStatus from '../components/SaveStatus'
import { useData } from '../data/DataProvider'
import { mistakes } from '../lib/progress'
import { optionOrder, possiblePoints, shuffle } from '../lib/quiz'
import type { Question } from '../lib/types'
import { useSaver } from '../lib/useSaver'

export default function Practice() {
  const [params] = useSearchParams()
  return <Session key={params.toString()} topicId={params.get('topic')} onlyMistakes={params.has('mistakes')} />
}

function Session({ topicId, onlyMistakes }: { topicId: string | null; onlyMistakes: boolean }) {
  const { topics, questions, attempts } = useData()
  // Fixed when the session starts, so answering does not change the list being worked through.
  const [items] = useState(() =>
    shuffle(onlyMistakes ? mistakes(attempts, questions) : questions.filter((q) => q.topic_id === topicId)),
  )
  const [position, setPosition] = useState(0)
  const [earned, setEarned] = useState(0)
  const { status, save, retry } = useSaver()

  const title = onlyMistakes ? 'Retry my mistakes' : (topics.find((t) => t.id === topicId)?.title ?? 'Practice')
  if (!items.length)
    return (
      <>
        <h1>{title}</h1>
        <p>{onlyMistakes ? 'No mistakes to retry' : 'No questions here yet'}</p>
        <Link to="/">Choose a topic</Link>
      </>
    )

  if (position >= items.length)
    return (
      <>
        <h1>You scored {earned} of {items.reduce((sum, q) => sum + possiblePoints(q), 0)}</h1>
        <SaveStatus status={status} onRetry={retry} />
        <Link to="/">Choose another topic</Link>
      </>
    )

  const question = items[position]
  return (
    <>
      <h1>{title}</h1>
      <p className="muted">Question {position + 1} of {items.length}</p>
      <Item
        key={position}
        question={question}
        last={position === items.length - 1}
        onNext={() => setPosition(position + 1)}
        onScored={(points) => {
          setEarned(earned + points)
          save([{
            id: crypto.randomUUID(), question_id: question.id, mode: 'practice', mock_id: null,
            earned: points, possible: possiblePoints(question),
          }])
        }}
      />
      <SaveStatus status={status} onRetry={retry} />
    </>
  )
}

type ItemProps = { question: Question; last: boolean; onNext(): void; onScored(points: number): void }

function Item({ question, last, onNext, onScored }: ItemProps) {
  const [order] = useState(() => (question.kind === 'mcq' ? optionOrder(question) : []))
  const [choice, setChoice] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [reveal, setReveal] = useState(false)
  const [score, setScore] = useState<number | null>(null)

  function finish(points: number) {
    setScore(points)
    onScored(points)
  }

  return (
    <>
      {question.kind === 'mcq' ? (
        <McqCard
          question={question}
          order={order}
          choice={choice}
          reveal={choice !== null}
          onChoose={(index) => {
            setChoice(index)
            finish(Number(index === question.correct_index))
          }}
        />
      ) : (
        <OpenCard
          question={question}
          text={text}
          reveal={reveal}
          score={score}
          onText={setText}
          onReveal={() => setReveal(true)}
          onScore={finish}
        />
      )}
      {/* Once the model answer is shown, the score has to be saved before moving on. */}
      {(score !== null || !reveal) && (
        <button className={score === null ? '' : 'primary'} onClick={onNext}>
          {last ? 'Finish' : score === null ? 'Skip' : 'Next question'}
        </button>
      )}
    </>
  )
}
