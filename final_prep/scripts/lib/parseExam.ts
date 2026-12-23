import type { McqQuestion, OpenPart, OpenQuestion, Question } from '../../src/lib/types.ts'

const HEADING = /^#{2,3} ([AB]\d+)\. (.+)$/
const PART = /^\*\*\(([a-z])\)\*\*\s+(.+?)\s*\[(\d+) points?\]\s*$/
const ANSWER_PART = /^\*\*\(([a-z])\) (.+)\*\*$/

export function parseExam(md: string, topicOf: Record<string, string>): Question[] {
  const blocks: { key: string; title: string; lines: string[] }[] = []
  for (const line of md.split(/\r?\n/)) {
    const heading = line.match(HEADING)
    if (heading) blocks.push({ key: heading[1].toLowerCase(), title: heading[2].trim(), lines: [] })
    else if (/^# /.test(line) || line === '---') continue
    else blocks.at(-1)?.lines.push(line)
  }
  return blocks.map(({ key, title, lines }) => {
    const id = `exam-${key}`
    const topic_id = topicOf[key]
    if (!topic_id) throw new Error(`${id}: no topic given`)
    return key.startsWith('a') ? parseMcq(id, topic_id, title, lines) : parseOpen(id, topic_id, title, lines)
  })
}

function parseMcq(id: string, topic_id: string, prompt: string, lines: string[]): McqQuestion {
  const raw = lines.filter((l) => l.startsWith('- ')).map((l) => l.slice(2).trim())
  const correct_index = raw.findIndex((o) => o.includes('✅'))
  if (correct_index < 0) throw new Error(`${id}: no correct option marked`)
  const options = raw.map((o) => o.replace('✅', '').trim().replace(/^\*\*(.*)\*\*$/, '$1'))
  const explanation = lines.join('\n').match(/^\*\*(?:Explanation|Note):\*\*\s*([\s\S]+)/m)?.[1].trim() ?? null
  return { id, topic_id, kind: 'mcq', prompt, options, correct_index, explanation, parts: null }
}

function parseOpen(id: string, topic_id: string, title: string, lines: string[]): OpenQuestion {
  const split = lines.findIndex((l) => l.trim() === '### Answer')
  if (split < 0) throw new Error(`${id}: no answer section`)
  const question = lines.slice(0, split)

  const answers = new Map<string, string[]>()
  let current: string[] | undefined
  for (const line of lines.slice(split + 1)) {
    const start = line.match(ANSWER_PART)
    if (start) {
      current = [`**${start[2]}**`]
      answers.set(start[1], current)
    } else current?.push(line)
  }

  const parts: OpenPart[] = question.flatMap((line) => {
    const part = line.match(PART)
    if (!part) return []
    const answer = answers.get(part[1])?.join('\n').trim()
    if (!answer) throw new Error(`${id}: no answer for part (${part[1]})`)
    return [{ label: part[1], prompt: part[2], points: Number(part[3]), answer }]
  })
  if (!parts.length) throw new Error(`${id}: no parts found`)

  const context = question.slice(0, question.findIndex((l) => PART.test(l))).join('\n').trim()
  const prompt = [`**${title}**`, context].filter(Boolean).join('\n\n')
  return { id, topic_id, kind: 'open', prompt, options: null, correct_index: null, explanation: null, parts }
}
