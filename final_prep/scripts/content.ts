import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createClient } from '@supabase/supabase-js'
import type { Question } from '../src/lib/types.ts'
import { parseExam } from './lib/parseExam.ts'
import { validate } from './lib/validate.ts'

const EXAM_FILE = '../endterm/QA_Exam_Questions_and_Answers.md'
const TOPICS = [
  'intro', 'levels-types', 'design', 'docs', 'automation', 'playwright',
  'api', 'agile', 'cicd', 'mobile', 'performance', 'recap',
]
const EXAM_TOPICS: Record<string, string> = {
  a1: 'api', a2: 'api', a3: 'api', b1: 'api', b2: 'api',
  a4: 'agile', a5: 'agile', b3: 'agile', b4: 'agile',
  a6: 'cicd', a7: 'cicd', b5: 'cicd', b6: 'cicd',
  a8: 'mobile', a9: 'mobile', b7: 'mobile',
  a10: 'performance', b8: 'performance', b9: 'performance',
  b10: 'recap',
}

function count(questions: Question[]) {
  const mcq = questions.filter((q) => q.kind === 'mcq').length
  return `${questions.length} questions (${mcq} mcq, ${questions.length - mcq} open)`
}

function load(): Question[] {
  const questions = readdirSync('content')
    .filter((f) => f.endsWith('.json'))
    .sort()
    .flatMap((f) => JSON.parse(readFileSync(`content/${f}`, 'utf8')) as Question[])
  const errors = validate(questions, TOPICS)
  if (errors.length) throw new Error(`Fix these first:\n${errors.join('\n')}`)
  return questions
}

function database() {
  if (existsSync('.env.local')) process.loadEnvFile('.env.local')
  const { VITE_SUPABASE_URL: url, SUPABASE_SECRET_KEY: key } = process.env
  if (!url || !key) throw new Error('Set VITE_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local')
  return createClient(url, key, { auth: { persistSession: false } })
}

function toMarkdown(q: Question): string {
  const body =
    q.kind === 'mcq'
      ? [
          q.options.map((o, i) => `- ${i === q.correct_index ? `✅ **${o}**` : o}`).join('\n'),
          q.explanation && `*Why:* ${q.explanation}`,
        ]
      : q.parts.map((p) => `**(${p.label})** ${p.prompt} [${p.points}]\n\n*Answer:*\n\n${p.answer}`)
  return [`### ${q.id}`, q.prompt, ...body].filter(Boolean).join('\n\n')
}

async function main([command, target]: string[]) {
  if (command === 'parse') {
    const questions = parseExam(readFileSync(EXAM_FILE, 'utf8'), EXAM_TOPICS)
    mkdirSync('content', { recursive: true })
    writeFileSync('content/exam.json', JSON.stringify(questions, null, 2))
    console.log(count(questions))
  } else if (command === 'review') {
    const questions = load()
    const sections = TOPICS.map((t) => {
      const own = questions.filter((q) => q.topic_id === t)
      return [`## ${t}: ${count(own)}`, ...own.map(toMarkdown)].join('\n\n')
    })
    writeFileSync('content/review.md', `# Question review\n\n${sections.join('\n\n---\n\n')}\n`)
    console.log(`${count(questions)} written to content/review.md`)
  } else if (command === 'import') {
    const questions = load()
    // `published` is never sent: new rows default to false, existing rows keep their value.
    const { error } = await database().from('questions').upsert(questions)
    if (error) throw new Error(error.message)
    console.log(`Imported ${count(questions)}. New ones stay hidden until you publish them.`)
  } else if (command === 'publish' && target && [...TOPICS, 'exam', 'all'].includes(target)) {
    const update = database().from('questions').update({ published: true }, { count: 'exact' })
    const { error, count: changed } = await (target === 'all'
      ? update.neq('id', '')
      : target === 'exam'
        ? update.like('id', 'exam-%')
        : update.eq('topic_id', target))
    if (error) throw new Error(error.message)
    console.log(`Published ${changed} questions (${target})`)
  } else {
    throw new Error(`Usage: npm run content -- parse | review | import | publish <${[...TOPICS, 'exam', 'all'].join('|')}>`)
  }
}

main(process.argv.slice(2)).catch((e: Error) => {
  console.error(e.message)
  process.exitCode = 1
})
