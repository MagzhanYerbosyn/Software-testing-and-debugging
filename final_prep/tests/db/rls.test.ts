import { readFileSync } from 'node:fs'
import { PGlite } from '@electric-sql/pglite'
import { beforeEach, expect, it } from 'vitest'

const A = '00000000-0000-4000-8000-00000000000a'
const B = '00000000-0000-4000-8000-00000000000b'

let db: PGlite

async function as<T = Record<string, unknown>>(role: string, sub: string | null, sql: string): Promise<T[]> {
  await db.exec(`select set_config('request.jwt.claim.sub', '${sub ?? ''}', false); set role ${role};`)
  try {
    return (await db.query<T>(sql)).rows
  } finally {
    await db.exec('reset role')
  }
}

const attempt = (user: string | null, earned = 1) =>
  `insert into attempts (id, question_id, mode, earned, possible${user ? ', user_id' : ''})
   values (gen_random_uuid(), 'pub', 'practice', ${earned}, 1${user ? `, '${user}'` : ''})`

beforeEach(async () => {
  db = new PGlite()
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated, service_role;
    insert into auth.users values ('${A}'), ('${B}');
  `)
  await db.exec(readFileSync('supabase/migrations/0001_init.sql', 'utf8'))
  await db.exec(`
    insert into questions (id, topic_id, kind, prompt, options, correct_index, published) values
      ('pub', 'intro', 'mcq', 'P', '["a","b","c","d"]', 0, true),
      ('hidden', 'intro', 'mcq', 'H', '["a","b","c","d"]', 0, false);
  `)
})

it('seeds the 12 topics in order', async () => {
  const rows = await as<{ id: string }>('authenticated', A, 'select id from topics order by sort')
  expect(rows.map((r) => r.id)).toEqual([
    'intro', 'levels-types', 'design', 'docs', 'automation', 'playwright',
    'api', 'agile', 'cicd', 'mobile', 'performance', 'recap',
  ])
})

it('anon cannot read questions', async () => {
  await expect(as('anon', null, 'select * from questions')).rejects.toThrow(/permission denied/)
})

it('signed-in user reads only published questions', async () => {
  expect(await as('authenticated', A, 'select id from questions')).toEqual([{ id: 'pub' }])
})

it.each([
  `insert into questions (id, topic_id, kind, prompt, options, correct_index) values ('x','intro','mcq','P','["a","b","c","d"]',0)`,
  `update questions set published = true`,
  `delete from questions`,
])('signed-in user cannot change questions: %s', async (sql) => {
  await expect(as('authenticated', A, sql)).rejects.toThrow(/permission denied/)
})

it('user reads only their own attempts', async () => {
  await as('authenticated', A, attempt(null))
  expect(await as('authenticated', A, 'select id from attempts')).toHaveLength(1)
  expect(await as('authenticated', B, 'select id from attempts')).toHaveLength(0)
})

it('user cannot insert an attempt for someone else', async () => {
  await expect(as('authenticated', B, attempt(A))).rejects.toThrow(/row-level security/)
})

it('rejects earned > possible', async () => {
  await expect(as('authenticated', A, attempt(null, 2))).rejects.toThrow(/check constraint/)
})

const upsert = `insert into questions (id, topic_id, kind, prompt, options, correct_index)
  values ('pub','intro','mcq','Edited','["a","b","c","d"]',1)
  on conflict (id) do update set prompt = excluded.prompt, correct_index = excluded.correct_index`

it('upsert without "published" keeps a published question published', async () => {
  await as('service_role', null, upsert)
  expect(await as('service_role', null, `select prompt, published from questions where id = 'pub'`)).toEqual([
    { prompt: 'Edited', published: true },
  ])
})

it('updating a question keeps its attempts', async () => {
  await as('authenticated', A, attempt(null))
  await as('service_role', null, upsert)
  expect(await as('authenticated', A, 'select id from attempts')).toHaveLength(1)
})

it('sending the same attempt twice stores it once', async () => {
  const same = attempt(null).replace('gen_random_uuid()', `'${B}'`) + ' on conflict (id) do nothing'
  await as('authenticated', A, same)
  await as('authenticated', A, same)
  expect(await as('authenticated', A, 'select id from attempts')).toHaveLength(1)
})
