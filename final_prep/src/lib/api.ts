import { supabase } from './supabase'
import type { Attempt, NewAttempt, Question, Topic } from './types'

const PAGE = 1000 // Supabase returns at most this many rows per request

export async function fetchTopics(): Promise<Topic[]> {
  const { data, error } = await supabase.from('topics').select('id, title, sort').order('sort')
  if (error) throw new Error(error.message)
  return data
}

export async function fetchQuestions(): Promise<Question[]> {
  const { data, error } = await supabase
    .from('questions')
    .select('id, topic_id, kind, prompt, explanation, options, correct_index, parts')
    .order('id')
  if (error) throw new Error(error.message)
  return data as Question[]
}

export async function fetchAttempts(): Promise<Attempt[]> {
  const all: Attempt[] = []
  for (;;) {
    const { data, error } = await supabase
      .from('attempts')
      .select('id, question_id, mode, mock_id, earned, possible, created_at')
      .order('created_at')
      .order('id')
      .range(all.length, all.length + PAGE - 1)
    if (error) throw new Error(error.message)
    all.push(...(data as Attempt[]))
    if (data.length < PAGE) return all
  }
}

/** Ids are made in the browser, so sending the same attempt again changes nothing. */
export async function saveAttempts(attempts: NewAttempt[]): Promise<void> {
  const { error } = await supabase.from('attempts').upsert(attempts, { ignoreDuplicates: true })
  if (error) throw new Error(error.message)
}
