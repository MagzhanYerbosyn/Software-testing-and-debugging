import type { Attempt, Question } from './types'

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
