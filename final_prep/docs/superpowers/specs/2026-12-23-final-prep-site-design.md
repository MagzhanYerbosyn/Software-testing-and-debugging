# Final exam prep site: design

Status: approved in conversation, 2026-12-23

## Intent
Help the author and their classmates prepare for the Software Testing and
Debugging final by practising actively and finding weak topics, instead of
rereading slides.

## Goals
- **Sign-in:** Google. Each person sees only their own results.
- **Practice:** pick a week or topic, answer multiple-choice questions, see the
  explanation immediately.
- **Long answers:** write an answer, reveal the model answer, self-score against
  the points.
- **Mock exam:** timed mix of both types, results at the end.
- **Progress:** accuracy by topic, plus a "retry my mistakes" list.
- **Content:** the 20 existing questions (`../endterm/QA_Exam_Questions_and_Answers.md`)
  plus, per slide deck (`../Presentations/`, 11 decks), 10 new multiple-choice and
  2 new long-answer questions. One shared pool of 152: 120 multiple-choice and
  32 long-answer. Mock exams draw randomly from it.

## Non-goals
Admin panel, leaderboards, AI grading.

## Anti-goals
- Wrong answers presented as correct. The author reviews generated questions
  before they go live.
- Questions readable without signing in, including through the JS bundle or a
  public repository.

## Constraints
- Free to host and run.
- Free Supabase projects pause after about a week without activity and must be
  resumed manually.

## Approaches
1. **React + Vite + TypeScript, Supabase, Vercel (picked).** Login and Postgres
   included, no backend to write, TypeScript already familiar.
2. Next.js + Auth.js + hosted database. One framework, but more auth setup and
   server code than a quiz needs.
3. React + Firebase. No idle pause, but NoSQL is a clumsier fit for questions,
   attempts and scores.

## Decisions
- Questions live in Supabase; row-level security allows reads only to signed-in
  users, and only of published questions.
- Attempts are protected by row-level security so users access only their own.
- New questions are imported unpublished and published after the author's review.

## Left to the builder
Visual style, component structure, schema details, mock exam length and mix.
