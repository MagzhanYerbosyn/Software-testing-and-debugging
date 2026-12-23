# Final Prep Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A free site where the author and classmates sign in with Google and practise for the Software Testing and Debugging final.

**Architecture:** A static React app talks directly to Supabase, where row-level security (RLS) is the only access boundary. Pure logic (scoring, mock exams, parsing) lives in `src/lib` and `scripts/lib`, separate from the UI. Questions are written locally in git-ignored files and imported by script.

**Tech Stack:** React, Vite, TypeScript, react-router, `@supabase/supabase-js`, react-markdown + remark-gfm, plain CSS; Vitest, Testing Library, PGlite (runs the real migration without Docker), tsx; Vercel.

**Spec:** `docs/superpowers/specs/2026-12-23-final-prep-site-design.md`

## Global Constraints

- All paths are relative to `final_prep/`. Work on branch `final-prep-site`, never on `main`.
- Stage files by explicit path. The parent repo has unrelated untracked files.
- `content/` and `.env.local` are git-ignored. No question, answer, deck or secret is ever committed or bundled. Test fixtures use invented questions.
- Only `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` reach the browser. `SUPABASE_SECRET_KEY` is used only by scripts.
- Free tiers only. No admin panel, leaderboards or AI grading.
- Generated questions are imported unpublished; only the author's explicit command publishes them.

## Review Focus

1. Refreshing or closing the tab mid-mock: answers and the original deadline survive (Task 5).
2. The deadline passes while the laptop sleeps: the exam ends on wake and no time is gained (Tasks 3, 5).
3. Saving results fails (offline or paused Supabase): the user sees an error and can retry without losing or duplicating results (Tasks 4, 5).
4. A topic has no questions, or fewer than requested: a clear message or a shorter set, never a crash (Tasks 3, 4).
5. Re-importing edited content: published questions stay published and attempts survive (Tasks 1, 2).

## Shared Types (`src/lib/types.ts`, created in Task 1)

```ts
export type Topic = { id: string; title: string; sort: number }
export type OpenPart = { label: string; prompt: string; points: number; answer: string }
type Base = { id: string; topic_id: string; prompt: string; explanation: string | null }
export type McqQuestion = Base & { kind: 'mcq'; options: string[]; correct_index: number; parts: null }
export type OpenQuestion = Base & { kind: 'open'; options: null; correct_index: null; parts: OpenPart[] }
export type Question = McqQuestion | OpenQuestion
export type NewAttempt = { id: string; question_id: string; mode: 'practice' | 'mock'; mock_id: string | null; earned: number; possible: number }
export type Attempt = NewAttempt & { created_at: string }
```

Attempt ids are generated in the browser, so a retried save cannot create duplicates.

---

### Task 1: App scaffold and secured database

**Files:**
- Create: Vite `react-ts` scaffold, `.gitignore`, `.env.example`, `vercel.json`, `src/lib/types.ts`, `supabase/migrations/0001_init.sql`
- Test: `tests/db/rls.test.ts`

**Interfaces:**
- Produces: the shared types; tables `topics`, `questions`, `attempts`; scripts `npm run dev | build | test`.

- [ ] **Step 1: Scaffold** in place without touching `docs/`. Install the stack. Ignore `node_modules`, `dist`, `content/`, `.env.local`. `vercel.json` rewrites every path to `/index.html`.

- [ ] **Step 2: Write failing RLS tests.** Before the migration, PGlite creates roles `anon`, `authenticated` and `service_role` (with `bypassrls`), schema `auth`, `auth.users(id uuid primary key)`, and `auth.uid()` reading `current_setting('request.jwt.claim.sub', true)::uuid`. Seed one published question, one unpublished question, and users A and B. Tests:

```ts
it('anon cannot read questions')                  // rejects: permission denied
it('signed-in user reads only published questions') // ids equal ['pub']
it('signed-in user cannot insert, update or delete questions') // rejects
it('user reads only their own attempts')          // B sees 0 of A's rows
it('user cannot insert an attempt for someone else') // rejects: row-level security
it('rejects earned > possible')                   // rejects: check constraint
it('upsert without "published" keeps a published question published') // true
it('updating a question keeps its attempts')      // count unchanged
```

- [ ] **Step 3: Run** `npm test -- tests/db`. Expected: FAIL, migration missing.

- [ ] **Step 4: Write the migration.**
  - `topics`: `id text pk, title text, sort int`.
  - `questions`: columns from `Question`, plus `published boolean not null default false`. `options` and `parts` are `jsonb`. A check requires options and `correct_index` for `mcq`, and parts for `open`.
  - `attempts`: columns from `Attempt`, plus `user_id uuid not null default auth.uid() references auth.users on delete cascade`. `question_id` references `questions`. `created_at timestamptz default now()`. Check: `possible > 0 and earned between 0 and possible`. Index: `(user_id, created_at)`.
  - Enable RLS on all three. Revoke all from `anon` and `authenticated`, then grant `authenticated` select on all three and insert on `attempts`. Grant `service_role` full access.
  - Policies: topics are readable by `authenticated`; questions where `published`; attempts select and insert where `user_id = (select auth.uid())`.
  - Seed topics in order: `intro` Introduction to testing; `levels-types` Testing levels and types; `design` Test design techniques; `docs` Test documentation and bug reporting; `automation` Introduction to test automation; `playwright` Web automation with Playwright; `api` API testing; `agile` Agile, Scrum and QA; `cicd` CI/CD and QA in DevOps; `mobile` Mobile testing; `performance` Performance testing; `recap` Recap and risk-based decisions.

- [ ] **Step 5: Run** `npm test -- tests/db && npm run build`. Expected: PASS and a clean build.
- [ ] **Step 6: Commit** `scaffold app and secured schema`.

### Task 2: Question import, review and publish scripts

**Files:**
- Create: `scripts/lib/parseExam.ts`, `scripts/lib/validate.ts`, `scripts/content.ts`
- Test: `tests/content/parseExam.test.ts`, `tests/content/validate.test.ts`

**Interfaces:**
- Consumes: `Question`.
- Produces: `parseExam(md: string, topicOf: Record<string, string>): Question[]`; `validate(questions: Question[], topicIds: string[]): string[]` (an empty array means valid); and these commands:
  - `npm run content -- parse` reads the exam file and writes `content/exam.json`
  - `npm run content -- review` writes `content/review.md`, with correct answers marked
  - `npm run content -- import` validates and upserts all of `content/*.json`, never sending `published`
  - `npm run content -- publish <topicId|exam|all>` publishes and prints the count

- [ ] **Step 1: Write failing parser tests** using invented questions in the source format:

```ts
it('parses an MCQ, removing bold and the check mark')  // options[1] === 'Right', correct_index === 1
it('reads **Explanation:** and **Note:** as explanation; null when absent')
it('keeps HTTP bodies, code fences and tables in the prompt')
it('splits an open question into parts with points')   // [{label:'a',points:3},{label:'b',points:2}]
it('matches each answer section to its part, keeping numbered lists')
it('throws naming the question when a part has no answer or no topic')
```

- [ ] **Step 2: Run** `npm test -- tests/content`. Expected: FAIL.
- [ ] **Step 3: Implement `parseExam`.** Ids are `exam-a1` to `exam-b10`. For open questions, `prompt` is the heading title plus everything before part (a). Topic map: A1-A3, B1, B2 `api`; A4, A5, B3, B4 `agile`; A6, A7, B5, B6 `cicd`; A8, A9, B7 `mobile`; A10, B8, B9 `performance`; B10 `recap`.
- [ ] **Step 4: Write failing validator tests.** Each of these returns one error naming the question id: duplicate id, unknown topic, `correct_index` out of range, duplicate options, an MCQ without exactly 4 options, an open question with no parts, points not above 0. A valid set returns `[]`.
- [ ] **Step 5: Implement `validate` and `content.ts`.** Import stops before any write if validation returns errors.
- [ ] **Step 6: Run** `npm test -- tests/content && npm run content -- parse`. Expected: PASS and `20 questions (10 mcq, 10 open)`. Compare `content/exam.json` with the source, especially B3's nested criteria and B9's table.
- [ ] **Step 7: Commit** the scripts and tests only.

### Task 3: Practice, mock and progress logic

**Files:**
- Create: `src/lib/quiz.ts`, `src/lib/mock.ts`, `src/lib/progress.ts`
- Test: `src/lib/quiz.test.ts`, `src/lib/mock.test.ts`, `src/lib/progress.test.ts`

**Interfaces:**
- Consumes: shared types.
- Produces:

```ts
// quiz.ts
shuffle<T>(items: T[], rng?: () => number): T[]            // does not mutate
optionOrder(q: McqQuestion, rng?: () => number): number[]  // original indexes in display order
possiblePoints(q: Question): number                        // mcq 1; open = sum of part points
// mock.ts
const MOCK = { mcq: 10, open: 3, minutes: 60 }
type MockState = { id: string; deadline: number; questionIds: string[]; optionOrders: Record<string, number[]>;
  choices: Record<string, number>; texts: Record<string, string>; selfScores: Record<string, number>;
  phase: 'answering' | 'scoring' | 'done' }
createMock(questions: Question[], now: number, rng?: () => number): MockState
remainingMs(state: MockState, now: number): number         // never below 0
toAttempts(state: MockState, questions: Question[]): NewAttempt[]
// progress.ts
accuracyByTopic(attempts: Attempt[], questions: Question[]): { topicId: string; earned: number; possible: number; percent: number }[]
mistakes(attempts: Attempt[], questions: Question[]): Question[]
```

- [ ] **Step 1: Write failing tests:**

```ts
it('shuffle keeps every item and does not mutate')
it('optionOrder is a permutation of 0..3')
it('createMock picks 10 mcq then 3 open, deadline now + 3_600_000')
it('createMock uses what exists when there are fewer questions')
it('remainingMs is 0 after the deadline')
it('toAttempts scores mcq 1 or 0, open by self-score, unanswered 0')
it('toAttempts gives the same attempt ids when called twice') // safe retry
it('accuracyByTopic counts only the latest attempt per question')
it('mistakes lists questions whose latest attempt is below full marks')
it('a mistake answered correctly later leaves the list')
it('attempts on unpublished questions are ignored')
```

- [ ] **Step 2: Run** `npm test -- src/lib`. Expected: FAIL.
- [ ] **Step 3: Implement.** Mock attempt ids must be valid UUIDs derived from the mock id and question id with UUID v5 (`uuid` package).
- [ ] **Step 4: Run** `npm test -- src/lib`. Expected: PASS.
- [ ] **Step 5: Commit** `add quiz, mock and progress logic`.

### Task 4: Sign-in, practice and long answers

**Files:**
- Create: `src/lib/supabase.ts`, `src/lib/api.ts`, `src/auth/AuthProvider.tsx`, `src/pages/{SignIn,Home,Practice}.tsx`, `src/components/{Layout,Markdown,McqCard,OpenCard,SaveStatus}.tsx`, `src/styles.css`
- Modify: `src/App.tsx`, `src/main.tsx`
- Test: `src/pages/Practice.test.tsx`, `src/App.test.tsx`

**Interfaces:**
- Consumes: Task 3 functions.
- Produces:

```ts
// api.ts: each throws Error on failure
fetchTopics(): Promise<Topic[]>
fetchQuestions(): Promise<Question[]>
fetchAttempts(): Promise<Attempt[]>                    // pages past Supabase's 1000-row limit
saveAttempts(attempts: NewAttempt[]): Promise<void>    // a duplicate id counts as already saved
// components
McqCard(props: { question: McqQuestion; order: number[]; choice: number | null; reveal: boolean; onChoose(i: number): void })
OpenCard(props: { question: OpenQuestion; text: string; reveal: boolean; onText(t: string): void; onReveal(): void; onScore(points: number): void })
SaveStatus(props: { status: 'idle' | 'saving' | 'saved' | 'error'; onRetry(): void })
```

Since users have no update grant on `attempts`, `saveAttempts` uses an upsert with `ignoreDuplicates: true`.

- [ ] **Step 1: Write failing tests** with `api.ts` and auth mocked:

```ts
it('signed-out visitors see only "Sign in with Google"; fetchQuestions is not called')
it('choosing an option shows correct/incorrect and the explanation')
it('a choice cannot be changed after the reveal')
it('an open question hides the model answer until "Show model answer"')
it('self-scores each part from 0 to its points and saves the sum')
it('a failed save shows "Could not save" and Retry sends the same id')
it('an empty topic shows "No questions here yet"')
it('/practice?mistakes=1 shows only mistakes')
```

- [ ] **Step 2: Run** `npm test -- src`. Expected: FAIL.
- [ ] **Step 3: Implement.** Use `signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })`. Routes: `/`, `/practice?topic=<id>`, `/practice?mistakes=1`. Home lists topics with question counts. Markdown never renders raw HTML. The layout works at 360 px, by keyboard, and in light and dark mode; correct and incorrect are shown by text as well as colour.
- [ ] **Step 4: Run** `npm test && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `add sign-in and practice`.

### Task 5: Mock exam and progress pages

**Files:**
- Create: `src/lib/mockStorage.ts`, `src/pages/{Mock,Progress}.tsx`
- Modify: `src/App.tsx`, `src/components/Layout.tsx`
- Test: `src/pages/Mock.test.tsx`, `src/pages/Progress.test.tsx`

**Interfaces:**
- Consumes: Task 3 logic, Task 4 API and components.
- Produces: `loadMock(userId: string): MockState | null`, `storeMock(userId: string, s: MockState): void`, `clearMock(userId: string): void`, using `localStorage` key `mock:<userId>`.

- [ ] **Step 1: Write failing tests** with fake timers:

```ts
it('shows no correct answers or model answers while answering')
it('remounting restores answers and the original deadline')
it('jumping the clock past the deadline moves to scoring')
it('Finish asks for confirmation when questions are unanswered')
it('scoring shows model answers; results total mcq and self-scores')
it('a failed save keeps the stored mock and offers Retry')
it('a successful save clears the stored mock')
it('another user on the same browser does not see the stored mock')
it('Progress shows percent per topic, weakest first, and links to mistakes')
it('Progress with no attempts invites the user to practise')
```

- [ ] **Step 2: Run** `npm test -- src/pages`. Expected: FAIL.
- [ ] **Step 3: Implement** routes `/mock` and `/progress`. The timer calls `remainingMs(state, Date.now())` every second and on `visibilitychange`; it never counts down its own variable.
- [ ] **Step 4: Run** `npm test && npm run build`. Expected: PASS.
- [ ] **Step 5: Commit** `add mock exam and progress`.

### Task 6: New questions from the decks

**Files:**
- Create (git-ignored): `content/week-01.json` to `content/week-13.json`, one per deck (weeks 8 and 9 share one), and `content/review.md`

**Interfaces:**
- Consumes: `Question` and the Task 2 commands.

- [ ] **Step 1: Extract text** from all 11 decks, including speaker notes, keeping slide numbers.
- [ ] **Step 2: Write 10 MCQs per deck** (110 total), ids `w03-01` and so on. Weeks 8-9 split 5 `api` and 5 `agile`; week 13 uses `recap`. Each has 4 plausible options of similar length, one defensible answer, and an explanation ending with its source, such as `(Week 3, slide 18)`. Test understanding rather than slide trivia. Skip course logistics. Where a slide conflicts with the ISTQB syllabus, name the source in the question.
- [ ] **Step 3: Write 2 open questions per deck** (22 total), ids `w03-open-1` and so on. Weeks 8-9 have 1 `api` and 1 `agile`. Each has 2 or 3 parts totalling 6 to 8 points, in the style of B1-B10, with a model answer per part that makes clear what earns each point and cites its slides.
- [ ] **Step 4: Check every question** against its cited slide, and rewrite any with a second defensible answer.
- [ ] **Step 5: Run** `npm run content -- review`. Expected: no validation errors and 152 questions (120 mcq, 32 open) in `content/review.md`.
- [ ] **Step 6: Author review.** The author reads `content/review.md` and corrects or rejects questions. Nothing from this task is published before that.

### Task 7: Go live

**Files:**
- Create: `README.md` (setup, content commands, resuming a paused project)

The author does the account steps, with exact guidance from the implementer.

- [ ] **Step 1 (author): Supabase.** Create a free project, run `0001_init.sql` in the SQL editor, and put the URL, publishable key and secret key in `.env.local`.
- [ ] **Step 2 (author): Google sign-in.** Create a Google OAuth web client with Supabase's callback URL and enable Google in Supabase. Publish the consent screen to production; in testing mode only listed test users can sign in.
- [ ] **Step 3: Import** with `npm run content -- import`, then `publish exam`. After Task 6's review, publish the approved topics.
- [ ] **Step 4 (author): Vercel.** Push the branch, import the repo with root directory `final_prep`, and set only the two `VITE_` variables. Add the live URL to Supabase's Site URL and redirect list, along with `http://localhost:5173`.
- [ ] **Step 5: Verify the live site.**
  - Requesting `/rest/v1/questions` with only the publishable key returns a permission error.
  - Searching `dist/` for the secret key and a phrase from a real question finds nothing.
  - Opening `/progress` directly loads the app.
  - Two Google accounts each see only their own attempts.
  - Practice, a refreshed mock exam and progress work on a phone.
- [ ] **Step 6: Commit** `add setup guide`.
