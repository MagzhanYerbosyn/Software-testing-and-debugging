import { Link } from 'react-router'
import RunStrip from '../components/RunStrip'
import { useData } from '../data/DataProvider'
import { accuracyByTopic, mistakes, outcomes } from '../lib/progress'

export default function Progress() {
  const { topics, questions, attempts } = useData()
  const rows = accuracyByTopic(attempts, questions).sort((a, b) => a.percent - b.percent)
  const wrong = mistakes(attempts, questions).length
  const title = (id: string) => topics.find((t) => t.id === id)?.title ?? id

  if (!rows.length)
    return (
      <>
        <h1>Progress</h1>
        <p className="mt-3 text-muted">Answer a few questions and your accuracy by topic will show up here.</p>
        <Link to="/" className="btn btn-primary mt-6">Choose a topic</Link>
      </>
    )

  // Grouped by result: in question order, this many marks would be noise.
  const rank = ['pass', 'partial', 'fail', 'todo']
  const all = outcomes(attempts, questions).sort((a, b) => rank.indexOf(a) - rank.indexOf(b))
  const sum = (key: 'earned' | 'possible') => rows.reduce((total, r) => total + r[key], 0)
  const untouched = topics.filter(
    (t) => questions.some((q) => q.topic_id === t.id) && !rows.some((r) => r.topicId === t.id),
  )
  return (
    <>
      <h1>Progress</h1>
      <section className="panel mt-5 p-6 sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="text-6xl font-bold tracking-tight tabular-nums">{Math.round((100 * sum('earned')) / sum('possible'))}%</p>
            <p className="mt-2 text-muted">of points, counting your latest answer to each question</p>
          </div>
          {wrong > 0 && (
            <Link to="/practice?mistakes=1" className="btn btn-primary">Retry {wrong === 1 ? '1 mistake' : `${wrong} mistakes`}</Link>
          )}
        </div>
        <div className="mt-6"><RunStrip results={all} tall /></div>
        <p className="mt-2 text-sm text-muted tabular-nums">{all.filter((o) => o !== 'todo').length} of {all.length} questions answered</p>
      </section>

      <h2 className="mt-10">By topic, weakest first</h2>
      <ul aria-label="Accuracy by topic" className="mt-2 divide-y divide-line">
        {rows.map((r) => (
          <li key={r.topicId} className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-4 sm:grid-cols-[16rem_1fr_7rem_3.5rem]">
            <Link to={`/practice?topic=${r.topicId}`} className="font-medium hover:text-accent hover:underline">{title(r.topicId)}</Link>{' '}
            <span aria-hidden className="order-last col-span-2 h-2.5 overflow-hidden rounded-full bg-line sm:order-none sm:col-span-1">
              <span className="block h-full rounded-full bg-accent" style={{ width: `${r.percent}%` }} />
            </span>
            <span className="hidden text-right text-sm text-muted tabular-nums sm:block">{r.earned} of {r.possible}</span>{' '}
            <span className="text-right font-semibold tabular-nums">{r.percent}%</span>
          </li>
        ))}
      </ul>

      {untouched.length > 0 && (
        <>
          <h2 className="mt-10">Not practised yet</h2>
          <ul className="mt-4 flex flex-wrap gap-3">
            {untouched.map((t) => <li key={t.id}><Link to={`/practice?topic=${t.id}`} className="btn">{t.title}</Link></li>)}
          </ul>
        </>
      )}
    </>
  )
}
