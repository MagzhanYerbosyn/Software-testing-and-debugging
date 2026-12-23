import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import McqCard from '../components/McqCard'
import OpenCard from '../components/OpenCard'
import RunStrip from '../components/RunStrip'
import SaveStatus from '../components/SaveStatus'
import { useData } from '../data/DataProvider'
import { mistakes, outcomeOf } from '../lib/progress'
import { optionOrder, possiblePoints, shuffle } from '../lib/quiz'
import type { Question } from '../lib/types'
import { useSaver } from '../lib/useSaver'

export default function Practice() {
  const [params] = useSearchParams()
  return (
    <div className="mx-auto max-w-2xl">
      <Session key={params.toString()} topicId={params.get('topic')} onlyMistakes={params.has('mistakes')} />
    </div>
  )
}

function Session({ topicId, onlyMistakes }: { topicId: string | null; onlyMistakes: boolean }) {
  const { topics, questions, attempts } = useData()
  // Fixed when the session starts, so answering does not change the list being worked through.
  const [items] = useState(() =>
    shuffle(onlyMistakes ? mistakes(attempts, questions) : questions.filter((q) => q.topic_id === topicId)),
  )
  const [position, setPosition] = useState(0)
  const [scores, setScores] = useState<Record<number, number>>({})
  const { status, save, retry } = useSaver()

  const title = onlyMistakes ? 'Retry my mistakes' : (topics.find((t) => t.id === topicId)?.title ?? 'Practice')
  if (!items.length)
    return (
      <>
        <h1>{title}</h1>
        <p className="mt-3 text-muted">{onlyMistakes ? 'No mistakes to retry' : 'No questions here yet'}</p>
        <Link to="/" className="btn mt-6">Choose a topic</Link>
      </>
    )

  const results = items.map((q, i) =>
    outcomeOf(scores[i] === undefined ? undefined : { earned: scores[i], possible: possiblePoints(q) }),
  )

  if (position >= items.length) {
    const earned = Object.values(scores).reduce((sum, n) => sum + n, 0)
    return (
      <>
        <p className="font-medium text-muted">{title}</p>
        <h1 className="mt-1 text-4xl">You scored {earned} of {items.reduce((sum, q) => sum + possiblePoints(q), 0)}</h1>
        <div className="my-6"><RunStrip results={results} tall /></div>
        <SaveStatus status={status} onRetry={retry} />
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/" className="btn btn-primary">Choose another topic</Link>
          <Link to="/progress" className="btn">See progress</Link>
        </div>
      </>
    )
  }

  const question = items[position]
  return (
    <>
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-xl">{title}</h1>
        <p className="shrink-0 text-sm text-muted tabular-nums">Question {position + 1} of {items.length}</p>
      </div>
      <div className="mt-3 mb-8"><RunStrip results={results} current={position} /></div>
      <Item
        key={position}
        question={question}
        first={position === 0}
        last={position === items.length - 1}
        onNext={() => setPosition(position + 1)}
        onScored={(points) => {
          setScores({ ...scores, [position]: points })
          save([{
            id: crypto.randomUUID(), question_id: question.id, mode: 'practice', mock_id: null,
            earned: points, possible: possiblePoints(question),
          }])
        }}
      />
      <div className="mt-4"><SaveStatus status={status} onRetry={retry} /></div>
    </>
  )
}

type ItemProps = { question: Question; first: boolean; last: boolean; onNext(): void; onScored(points: number): void }

function Item({ question, first, last, onNext, onScored }: ItemProps) {
  const [order] = useState(() => (question.kind === 'mcq' ? optionOrder(question) : []))
  const [choice, setChoice] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [reveal, setReveal] = useState(false)
  const [score, setScore] = useState<number | null>(null)
  const top = useRef<HTMLDivElement>(null)

  // Moving on removes the button that had focus, so take the reader to the new question.
  useEffect(() => {
    if (first) return
    top.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }, [first])

  function finish(points: number) {
    setScore(points)
    onScored(points)
  }

  function choose(index: number) {
    if (question.kind !== 'mcq' || choice !== null) return
    setChoice(index)
    finish(Number(index === question.correct_index))
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      const target = e.target as HTMLElement
      if (target.closest('input, textarea')) return
      const index = order[Number(e.key) - 1]
      if (index !== undefined) choose(index)
      // A focused button or link already reacts to Enter by itself.
      else if (e.key === 'Enter' && score !== null && !target.closest('button, a')) onNext()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  return (
    <div ref={top} tabIndex={-1} className="outline-none">
      {question.kind === 'mcq' ? (
        <McqCard question={question} order={order} choice={choice} reveal={choice !== null} onChoose={choose} />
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
        <div className="mt-6 flex items-center gap-4">
          <button className={score === null ? 'btn' : 'btn btn-primary'} onClick={onNext}>
            {last ? 'Finish' : score === null ? 'Skip' : 'Next question'}
          </button>
          {question.kind === 'mcq' && (
            <span className="hidden text-sm text-muted pointer-fine:inline">
              {score === null ? 'Press 1 to 4 to answer' : 'Press Enter to continue'}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
