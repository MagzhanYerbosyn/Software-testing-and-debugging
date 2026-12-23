import { Link } from 'react-router'
import RunStrip from '../components/RunStrip'
import { useData } from '../data/DataProvider'
import { MOCK } from '../lib/mock'
import { accuracyByTopic, outcomes, suggestTopic } from '../lib/progress'

const lead = 'group flex flex-col justify-between gap-6 rounded-2xl p-6'

export default function Home() {
  const { topics, questions, attempts } = useData()
  const next = suggestTopic(attempts, questions, topics)
  const accuracy = new Map(accuracyByTopic(attempts, questions).map((r) => [r.topicId, r.percent]))

  return (
    <>
      <h1>What to practise next</h1>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        {next && (
          <Link to={`/practice?topic=${next.topic.id}`} className={`${lead} bg-accent text-on-accent hover:brightness-110`}>
            <span>{next.percent === null ? 'Start with' : next.percent < 100 ? 'Weakest topic' : 'Still to finish'}</span>{' '}
            <span className="flex items-end justify-between gap-4">
              <span className="text-2xl leading-tight font-bold">{next.topic.title}</span>{' '}
              {next.percent !== null && <span className="text-2xl font-bold tabular-nums">{next.percent}%</span>}
            </span>
          </Link>
        )}
        <Link to="/mock" className={`${lead} border border-line bg-surface hover:border-accent`}>
          <span className="text-muted">{MOCK.minutes} minutes, all topics</span>{' '}
          <span className="text-2xl leading-tight font-bold">Take a mock exam</span>
        </Link>
      </div>

      <h2 className="mt-12">All topics</h2>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((t) => {
          const own = questions.filter((q) => q.topic_id === t.id)
          if (!own.length)
            return (
              <li key={t.id} className="rounded-xl border border-dashed border-line p-5 text-muted">
                <p className="font-semibold">{t.title}</p>
                <p className="mt-1 text-sm">No questions yet</p>
              </li>
            )
          const results = outcomes(attempts, own)
          const percent = accuracy.get(t.id)
          return (
            <li key={t.id}>
              <Link to={`/practice?topic=${t.id}`} className="panel flex h-full flex-col justify-between gap-5 p-5 hover:border-accent">
                <span className="font-semibold">{t.title}</span>{' '}
                <span>
                  <span className="mb-2 flex justify-between text-sm text-muted tabular-nums">
                    <span>{results.filter((r) => r !== 'todo').length} of {own.length} answered</span>{' '}
                    {percent !== undefined && <span className="font-semibold text-ink">{percent}%</span>}
                  </span>{' '}
                  <RunStrip results={results} />
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
