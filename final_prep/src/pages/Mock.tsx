import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useUser } from '../auth/AuthProvider'
import McqCard from '../components/McqCard'
import OpenCard from '../components/OpenCard'
import SaveStatus from '../components/SaveStatus'
import { useData } from '../data/DataProvider'
import { createMock, MOCK, remainingMs, toAttempts, type MockState } from '../lib/mock'
import { clearMock, loadMock, storeMock } from '../lib/mockStorage'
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
      <>
        <h1>Score your long answers</h1>
        <p>Compare each answer with the model answer and give yourself points. Blank answers score 0.</p>
        {opens.map((q) => (
          <OpenCard
            key={q.id}
            question={q}
            text={exam.texts[q.id] ?? ''}
            reveal
            score={exam.selfScores[q.id] ?? null}
            onText={() => {}}
            onReveal={() => {}}
            onScore={(points) => update({ ...exam, selfScores: { ...exam.selfScores, [q.id]: points } })}
          />
        ))}
        <button
          className="primary"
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
        {!allScored && <p className="muted">Save a score for every long answer first.</p>}
      </>
    )
  }

  const results = toAttempts(exam, questions)
  const sum = (key: 'earned' | 'possible') => results.reduce((total, r) => total + r[key], 0)
  return (
    <>
      <h1>You scored {sum('earned')} of {sum('possible')}</h1>
      <SaveStatus status={status} onRetry={() => void retry().then((ok) => ok && clearMock(userId))} />
      <p><Link to="/progress">See your progress by topic</Link></p>
      {status === 'saved' && <button onClick={() => setExam(null)}>Take another mock exam</button>}
      {items.map((q) =>
        q.kind === 'mcq' ? (
          <McqCard key={q.id} question={q} order={exam.optionOrders[q.id]} choice={exam.choices[q.id] ?? null} reveal onChoose={() => {}} />
        ) : (
          <OpenCard key={q.id} question={q} text={exam.texts[q.id] ?? ''} reveal score={exam.selfScores[q.id] ?? 0} onText={() => {}} onReveal={() => {}} onScore={() => {}} />
        ),
      )}
    </>
  )
}

function Intro({ questions, onStart }: { questions: Question[]; onStart(): void }) {
  const count = (kind: Question['kind'], max: number) => Math.min(max, questions.filter((q) => q.kind === kind).length)
  if (!questions.length)
    return (
      <>
        <h1>Mock exam</h1>
        <p>No questions here yet</p>
      </>
    )
  return (
    <>
      <h1>Mock exam</h1>
      <p>
        {count('mcq', MOCK.mcq)} multiple-choice and {count('open', MOCK.open)} long-answer questions from all topics, in {MOCK.minutes} minutes.
      </p>
      <p>The clock keeps running if you close the page, and your answers are kept in this browser. You score your own long answers at the end.</p>
      <button className="primary" onClick={onStart}>Start mock exam</button>
    </>
  )
}

type AnsweringProps = { exam: MockState; items: Question[]; onChange(next: MockState): void; onFinish(): void }

function Answering({ exam, items, onChange, onFinish }: AnsweringProps) {
  const [left, setLeft] = useState(() => remainingMs(exam, Date.now()))
  const [confirming, setConfirming] = useState(false)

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

  const unanswered = items.filter((q) =>
    q.kind === 'mcq' ? exam.choices[q.id] === undefined : !exam.texts[q.id]?.trim(),
  ).length
  const seconds = Math.ceil(left / 1000)

  return (
    <>
      <div className="exam-bar">
        <h1>Mock exam</h1>
        <p role="timer" aria-label="Time left">{Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, '0')}</p>
      </div>
      <ol className="exam">
        {items.map((q) => (
          <li key={q.id}>
            {q.kind === 'mcq' ? (
              <McqCard
                question={q}
                order={exam.optionOrders[q.id]}
                choice={exam.choices[q.id] ?? null}
                reveal={false}
                onChoose={(index) => onChange({ ...exam, choices: { ...exam.choices, [q.id]: index } })}
              />
            ) : (
              <OpenCard
                question={q}
                text={exam.texts[q.id] ?? ''}
                reveal={false}
                canReveal={false}
                score={null}
                onText={(text) => onChange({ ...exam, texts: { ...exam.texts, [q.id]: text } })}
                onReveal={() => {}}
                onScore={() => {}}
              />
            )}
          </li>
        ))}
      </ol>
      {confirming && unanswered > 0 ? (
        <div role="alert" className="confirm">
          <p>{unanswered === 1 ? '1 question is' : `${unanswered} questions are`} unanswered.</p>
          <button className="primary" onClick={() => setConfirming(false)}>Keep going</button>{' '}
          <button onClick={onFinish}>Finish anyway</button>
        </div>
      ) : (
        <button className="primary" onClick={() => (unanswered ? setConfirming(true) : onFinish())}>Finish exam</button>
      )}
    </>
  )
}
