import type { Question } from '../../src/lib/types.ts'

/** Returns one message per problem; an empty array means the set can be imported. */
export function validate(questions: Question[], topicIds: string[]): string[] {
  const errors: string[] = []
  const seen = new Set<string>()
  for (const q of questions) {
    const fail = (message: string) => errors.push(`${q.id}: ${message}`)
    if (seen.has(q.id)) fail('duplicate id')
    seen.add(q.id)
    if (!topicIds.includes(q.topic_id)) fail(`unknown topic "${q.topic_id}"`)
    if (!q.prompt.trim()) fail('empty prompt')
    if (q.kind === 'mcq') {
      if (q.options.length !== 4) fail('needs exactly 4 options')
      if (new Set(q.options).size !== q.options.length) fail('duplicate options')
      if (!Number.isInteger(q.correct_index) || q.correct_index < 0 || q.correct_index >= q.options.length)
        fail('correct_index out of range')
    } else {
      if (!q.parts.length) fail('no parts')
      if (q.parts.some((p) => !(p.points > 0))) fail('points must be above 0')
    }
  }
  return errors
}
