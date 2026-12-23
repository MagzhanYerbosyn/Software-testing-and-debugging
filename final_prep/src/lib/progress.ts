import type { Attempt, Question, Topic } from './types'

export type TopicAccuracy = { topicId: string; earned: number; possible: number; percent: number }

function latestByQuestion(attempts: Attempt[]): Map<string, Attempt> {
  const latest = new Map<string, Attempt>()
  for (const a of attempts) {
    const known = latest.get(a.question_id)
    if (!known || Date.parse(a.created_at) >= Date.parse(known.created_at)) latest.set(a.question_id, a)
  }
  return latest
}

export function accuracyByTopic(attempts: Attempt[], questions: Question[]): TopicAccuracy[] {
  const latest = latestByQuestion(attempts)
  const totals = new Map<string, { earned: number; possible: number }>()
  for (const q of questions) {
    const a = latest.get(q.id)
    if (!a) continue
    const t = totals.get(q.topic_id) ?? { earned: 0, possible: 0 }
    totals.set(q.topic_id, { earned: t.earned + a.earned, possible: t.possible + a.possible })
  }
  return [...totals].map(([topicId, t]) => ({ topicId, ...t, percent: Math.round((100 * t.earned) / t.possible) }))
}

export function mistakes(attempts: Attempt[], questions: Question[]): Question[] {
  const latest = latestByQuestion(attempts)
  return questions.filter((q) => {
    const a = latest.get(q.id)
    return a !== undefined && a.earned < a.possible
  })
}

export type Outcome = 'pass' | 'partial' | 'fail' | 'todo'

export function outcomeOf(result?: { earned: number; possible: number }): Outcome {
  if (!result) return 'todo'
  if (result.earned >= result.possible) return 'pass'
  return result.earned > 0 ? 'partial' : 'fail'
}

export function outcomes(attempts: Attempt[], questions: Question[]): Outcome[] {
  const latest = latestByQuestion(attempts)
  return questions.map((q) => outcomeOf(latest.get(q.id)))
}

/** What to practise next: the weakest topic, or else one that still has unanswered questions. */
export function suggestTopic(attempts: Attempt[], questions: Question[], topics: Topic[]) {
  const rows = accuracyByTopic(attempts, questions)
  const weakest = rows.filter((r) => r.percent < 100).sort((a, b) => a.percent - b.percent)[0]
  const latest = latestByQuestion(attempts)
  const id = weakest?.topicId ?? topics.find((t) => questions.some((q) => q.topic_id === t.id && !latest.has(q.id)))?.id
  const topic = topics.find((t) => t.id === id)
  return topic ? { topic, percent: rows.find((r) => r.topicId === id)?.percent ?? null } : null
}
