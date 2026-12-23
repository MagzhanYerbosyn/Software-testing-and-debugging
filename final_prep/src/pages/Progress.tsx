import { Link } from 'react-router'
import { useData } from '../data/DataProvider'
import { accuracyByTopic, mistakes } from '../lib/progress'

export default function Progress() {
  const { topics, questions, attempts } = useData()
  const rows = accuracyByTopic(attempts, questions).sort((a, b) => a.percent - b.percent)
  const wrong = mistakes(attempts, questions).length
  const title = (id: string) => topics.find((t) => t.id === id)?.title ?? id

  if (!rows.length)
    return (
      <>
        <h1>Progress</h1>
        <p>Answer a few questions and your accuracy by topic will show up here.</p>
        <Link to="/">Choose a topic</Link>
      </>
    )

  const untouched = topics.filter(
    (t) => questions.some((q) => q.topic_id === t.id) && !rows.some((r) => r.topicId === t.id),
  )
  return (
    <>
      <h1>Progress</h1>
      <p>Your latest answer to each question counts. Weakest topics come first.</p>
      {wrong > 0 && (
        <p><Link to="/practice?mistakes=1">Retry {wrong === 1 ? '1 mistake' : `${wrong} mistakes`}</Link></p>
      )}
      <div className="table-scroll">
        <table className="progress">
          <thead><tr><th scope="col">Topic</th><th scope="col">Points</th><th scope="col">Accuracy</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.topicId}>
                <td><Link to={`/practice?topic=${r.topicId}`}>{title(r.topicId)}</Link></td>
                <td>{r.earned} of {r.possible}</td>
                <td><meter min={0} max={100} value={r.percent} aria-hidden /> {r.percent}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {untouched.length > 0 && (
        <>
          <h2>Not practised yet</h2>
          <ul>{untouched.map((t) => <li key={t.id}><Link to={`/practice?topic=${t.id}`}>{t.title}</Link></li>)}</ul>
        </>
      )}
    </>
  )
}
