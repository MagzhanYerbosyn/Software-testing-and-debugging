import { Link } from 'react-router'
import { useData } from '../data/DataProvider'

export default function Home() {
  const { topics, questions } = useData()
  return (
    <>
      <h1>Choose a topic</h1>
      <ul className="topics">
        {topics.map((t) => {
          const count = questions.filter((q) => q.topic_id === t.id).length
          return (
            <li key={t.id}>
              <Link to={`/practice?topic=${t.id}`}>
                <span>{t.title}</span>{' '}
                <span className="muted">{count === 1 ? '1 question' : `${count} questions`}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}
