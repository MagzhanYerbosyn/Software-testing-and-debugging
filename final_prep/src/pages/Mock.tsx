import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useUser } from '../auth/AuthProvider'
import McqCard from '../components/McqCard'
import OpenCard from '../components/OpenCard'
import RunStrip from '../components/RunStrip'
import SaveStatus from '../components/SaveStatus'
import { useData } from '../data/DataProvider'
import { createMock, MOCK, remainingMs, toAttempts, type MockState } from '../lib/mock'
import { clearMock, loadMock, storeMock } from '../lib/mockStorage'
import { outcomeOf } from '../lib/progress'
import type { Question } from '../lib/types'
import { useSaver } from '../lib/useSaver'

export default function Mock() {
  const userId = useUser()!.id
  const { questions } = useData()
  const [exam, setExam] = useState(() => loadMock(userId))
  const { status, save, retry } = useSaver()

  const update = useCallback(
    (next: MockState) => {
      setExam(next)
      storeMock(userId, next)
    },
    [userId],
  )

  const submit = useCallback(
    async (done: MockState) => {
      if (await save(toAttempts(done, questions))) clearMock(userId)
    },
    [save, questions, userId],
  )

  // An exam that was finished but never saved (closed tab, no connection) is sent again on return.
  const [unsaved] = useState(() => (exam?.phase === 'done' ? exam : null))
  useEffect(() => {
    if (unsaved) void submit(unsaved)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, [unsaved])

  if (!exam) return <Intro questions={questions} onStart={() => update(createMock(questions, Date.now()))} />

  const items = exam.questionIds.flatMap((id) => questions.find((q) => q.id === id) ?? [])

  function finishAnswering(state: MockState) {
    const opens = items.filter((q) => q.kind === 'open')
    const blank = opens.filter((q) => !state.texts[q.id]?.trim())
    const next: MockState = {
      ...state,
      selfScores: Object.fromEntries(blank.map((q) => [q.id, 0])),
      phase: opens.length ? 'scoring' : 'done',
    }
    update(next)
    window.scrollTo(0, 0)
    if (next.phase === 'done') void submit(next)
  }

  if (exam.phase === 'answering')
    return <Answering exam={exam} items={items} onChange={update} onFinish={() => finishAnswering(exam)} />

  if (exam.phase === 'scoring') {
    const opens = items.filter((q) => q.kind === 'open')
    const allScored = opens.every((q) => exam.selfScores[q.id] !== undefined)
    return (
      <div className="mx-auto max-w-2xl">
        <h1>Score your long answers</h1>
        <p className="mt-3 text-muted">Compare each answer with the model answer and give yourself points. Blank answers score 0.</p>
        <div className="mt-8 divide-y divide-line">
          {opens.map((q) => (
            <div key={q.id} className="py-8 first:pt-0">
              <OpenCard
                question={q}
                text={exam.texts[q.id] ?? ''}
                reveal
                score={exam.selfScores[q.id] ?? null}
                onText={() => {}}
                onReveal={() => {}}
                onScore={(points) => update({ ...exam, selfScores: { ...exam.selfScores, [q.id]: points } })}
              />
            </div>
          ))}
        </div>
        <button
          className="btn btn-primary"
          disabled={!allScored}
          onClick={() => {
            const done: MockState = { ...exam, phase: 'done' }
            update(done)
            window.scrollTo(0, 0)
            void submit(done)
          }}
        >
          See results
        </button>
        {!allScored && <p className="mt-3 text-muted">Save a score for every long answer first.</p>}
      </div>
    )
  }

  const results = toAttempts(exam, questions)
  const sum = (key: 'earned' | 'possible') => results.reduce((total, r) => total + r[key], 0)
  return (
    <div className="mx-auto max-w-2xl">
      <p className="font-medium text-muted">Mock exam</p>
      <h1 className="mt-1 text-4xl">You scored {sum('earned')} of {sum('possible')}</h1>
      <div className="my-6"><RunStrip results={results.map(outcomeOf)} tall /></div>
      <SaveStatus status={status} onRetry={() => void retry().then((ok) => ok && clearMock(userId))} />
      <div className="mt-5 flex flex-wrap gap-3">
        {status === 'saved' && <button className="btn btn-primary" onClick={() => setExam(null)}>Take another mock exam</button>}
        <Link to="/progress" className="btn">See progress by topic</Link>
      </div>
      <h2 className="mt-12">Your answers</h2>
      <div className="divide-y divide-line">
        {items.map((q) => (
          <div key={q.id} className="py-8">
            {q.kind === 'mcq' ? (
              <McqCard question={q} order={exam.optionOrders[q.id]} choice={exam.choices[q.id] ?? null} reveal onChoose={() => {}} />
            ) : (
              <OpenCard question={q} text={exam.texts[q.id] ?? ''} reveal score={exam.selfScores[q.id] ?? 0} onText={() => {}} onReveal={() => {}} onScore={() => {}} />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function Intro({ questions, onStart }: { questions: Question[]; onStart(): void }) {
  const count = (kind: Question['kind'], max: number) => Math.min(max, questions.filter((q) => q.kind === kind).length)
  if (!questions.length)
    return (
      <>
        <h1>Mock exam</h1>
        <p className="mt-3 text-muted">No questions here yet</p>
      </>
    )
  return (
    <div className="mx-auto max-w-2xl">
      <h1>Mock exam</h1>
      <p className="mt-4 text-lg">
        {count('mcq', MOCK.mcq)} multiple-choice and {count('open', MOCK.open)} long-answer questions from all topics, in {MOCK.minutes} minutes.
      </p>
      <p className="mt-3 text-muted">
        The clock keeps running if you close the page, and your answers are kept in this browser. You score your own long answers at the end.
      </p>
      <button className="btn btn-primary mt-8 px-7" onClick={onStart}>Start mock exam</button>
    </div>
  )
}

type AnsweringProps = { exam: MockState; items: Question[]; onChange(next: MockState): void; onFinish(): void }

function Answering({ exam, items, onChange, onFinish }: AnsweringProps) {
  const [left, setLeft] = useState(() => remainingMs(exam, Date.now()))
  const [confirming, setConfirming] = useState(false)
  const [gridOpen, setGridOpen] = useState(false)

  // Depends on the deadline only: restarting the timer on every keystroke would stop the clock.
  const { deadline } = exam
  // Always read the clock against the fixed deadline, so sleeping or throttled tabs gain no time.
  useEffect(() => {
    const tick = () => setLeft(remainingMs({ deadline }, Date.now()))
    const timer = setInterval(tick, 1000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [deadline])

  useEffect(() => {
    if (left === 0) onFinish()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when time runs out
  }, [left])

  const isAnswered = (q: Question) =>
    q.kind === 'mcq' ? exam.choices[q.id] !== undefined : Boolean(exam.texts[q.id]?.trim())
  const unanswered = items.filter((q) => !isAnswered(q)).length
  const seconds = Math.ceil(left / 1000)
  const current = Math.min(exam.current ?? 0, items.length - 1)
  const question = items[current]

  function goTo(index: number) {
    onChange({ ...exam, current: index })
    setGridOpen(false)
    window.scrollTo(0, 0)
  }

  return (
    <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[1fr_17rem]">
      <aside className="panel sticky top-2 z-10 self-start p-4 lg:top-6 lg:col-start-2 lg:row-start-1 lg:p-5">
        <div className="flex items-center justify-between gap-3">
          <p role="timer" aria-label="Time left" className={`text-2xl font-bold tabular-nums ${left <= 5 * 60_000 ? 'text-fail' : ''}`}>
            {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}
          </p>
          <button className="btn px-3 text-sm whitespace-nowrap lg:hidden" aria-expanded={gridOpen} onClick={() => setGridOpen(!gridOpen)}>Questions</button>
          <button className="btn btn-primary px-3 text-sm whitespace-nowrap" onClick={() => (unanswered ? setConfirming(true) : onFinish())}>Finish exam</button>
        </div>
        {confirming && unanswered > 0 && (
          <div role="alert" className="mt-4 rounded-lg bg-accent-soft p-4">
            <p className="font-medium">{unanswered === 1 ? '1 question is' : `${unanswered} questions are`} unanswered.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="btn px-3 text-sm" onClick={() => setConfirming(false)}>Keep going</button>
              <button className="btn px-3 text-sm" onClick={onFinish}>Finish anyway</button>
            </div>
          </div>
        )}
        <div className={`mt-4 ${gridOpen ? '' : 'max-lg:hidden'}`}>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(2.75rem,1fr))] gap-2">
            {items.map((q, i) => (
              <button
                key={q.id}
                aria-label={`Question ${i + 1}, ${isAnswered(q) ? 'answered' : 'not answered'}`}
                aria-current={i === current ? 'step' : undefined}
                className={`h-11 rounded-lg border font-semibold tabular-nums ${isAnswered(q) ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:border-accent'} ${i === current ? 'outline-2 outline-offset-1 outline-accent' : ''}`}
                onClick={() => goTo(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <p className="mt-3 text-sm text-muted tabular-nums">{items.length - unanswered} of {items.length} answered</p>
        </div>
      </aside>

      <section className="min-w-0 lg:col-start-1 lg:row-start-1">
        <h1 className="sr-only">Mock exam</h1>
        <p className="mb-4 text-sm text-muted tabular-nums">Question {current + 1} of {items.length}</p>
        {question?.kind === 'mcq' && (
          <McqCard
            key={question.id}
            question={question}
            order={exam.optionOrders[question.id]}
            choice={exam.choices[question.id] ?? null}
            reveal={false}
            onChoose={(index) => onChange({ ...exam, choices: { ...exam.choices, [question.id]: index } })}
          />
        )}
        {question?.kind === 'open' && (
          <OpenCard
            key={question.id}
            question={question}
            text={exam.texts[question.id] ?? ''}
            reveal={false}
            canReveal={false}
            score={null}
            onText={(text) => onChange({ ...exam, texts: { ...exam.texts, [question.id]: text } })}
            onReveal={() => {}}
            onScore={() => {}}
          />
        )}
        <div className="mt-8 flex gap-3">
          {current > 0 && <button className="btn" onClick={() => goTo(current - 1)}>Back</button>}
          {current < items.length - 1 && <button className="btn btn-primary" onClick={() => goTo(current + 1)}>Next</button>}
        </div>
      </section>
    </div>
  )
}
