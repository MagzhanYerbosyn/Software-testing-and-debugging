import { expect, it } from 'vitest'
import { parseExam } from '../../scripts/lib/parseExam.ts'

const topics = { a1: 'api', a2: 'api', b1: 'cicd' }

const MCQ = `# Exam

# Part 1: Multiple Choice

### A1. Which colour is the sky?

- Green
- **Right, it is \`blue\`** ✅
- Red
- Grey - mostly

**Explanation:** Light scatters.

---
`

const OPEN = `# Part 2: Questions That Need a Longer Answer

## B1. Painting a fence

A fence needs paint:

\`\`\`
POST /fences/{id}
{ "colour": "<string>" }
\`\`\`

| Fence | Metres |
|---|---|
| North | 10 |

**(a)** List the colours. [3 points]
**(b)** Pick one. [1 point]

### Answer

**(a) The colours**

1. Red
   Given a red tin
2. Blue

**Bold line, not a part**

**(b) The pick**

Blue, see (a).
`

it('parses an MCQ, removing bold and the check mark', () => {
  const [q] = parseExam(MCQ, topics)
  expect(q).toEqual({
    id: 'exam-a1',
    topic_id: 'api',
    kind: 'mcq',
    prompt: 'Which colour is the sky?',
    options: ['Green', 'Right, it is `blue`', 'Red', 'Grey - mostly'],
    correct_index: 1,
    explanation: 'Light scatters.',
    parts: null,
  })
})

it('reads **Note:** as explanation, and null when absent', () => {
  expect(parseExam(MCQ.replace('Explanation:', 'Note:'), topics)[0].explanation).toBe('Light scatters.')
  expect(parseExam(MCQ.replace(/\*\*Explanation.*\n/, ''), topics)[0].explanation).toBeNull()
})

it('keeps code fences and tables in the prompt', () => {
  const [q] = parseExam(OPEN, topics)
  expect(q.id).toBe('exam-b1')
  expect(q.prompt).toMatch(/^\*\*Painting a fence\*\*\n\nA fence needs paint:/)
  expect(q.prompt).toContain('```\nPOST /fences/{id}\n{ "colour": "<string>" }\n```')
  expect(q.prompt).toContain('|---|---|\n| North | 10 |')
  expect(q.prompt).not.toContain('(a)')
})

it('splits an open question into parts with points', () => {
  const [q] = parseExam(OPEN, topics)
  expect(q.parts?.map(({ label, prompt, points }) => ({ label, prompt, points }))).toEqual([
    { label: 'a', prompt: 'List the colours.', points: 3 },
    { label: 'b', prompt: 'Pick one.', points: 1 },
  ])
})

it('matches each answer section to its part, keeping numbered lists', () => {
  const [q] = parseExam(OPEN, topics)
  expect(q.parts?.[0].answer).toBe(
    '**The colours**\n\n1. Red\n   Given a red tin\n2. Blue\n\n**Bold line, not a part**',
  )
  expect(q.parts?.[1].answer).toBe('**The pick**\n\nBlue, see (a).')
})

it('parses both kinds from one file', () => {
  expect(parseExam(`${MCQ}\n${OPEN}`, topics).map((q) => q.id)).toEqual(['exam-a1', 'exam-b1'])
})

it('throws naming the question when something is missing', () => {
  expect(() => parseExam(OPEN.replace('**(b) The pick**', ''), topics)).toThrow(/exam-b1.*\(b\)/)
  expect(() => parseExam(MCQ, {})).toThrow(/exam-a1.*topic/)
  expect(() => parseExam(MCQ.replace(' ✅', ''), topics)).toThrow(/exam-a1.*correct/)
})
