create table public.topics (
  id text primary key,
  title text not null,
  sort int not null
);

create table public.questions (
  id text primary key,
  topic_id text not null references public.topics,
  kind text not null check (kind in ('mcq', 'open')),
  prompt text not null,
  explanation text,
  options jsonb,
  correct_index int,
  parts jsonb,
  published boolean not null default false,
  constraint question_shape check (
    (kind = 'mcq' and options is not null and correct_index is not null and parts is null)
    or (kind = 'open' and parts is not null and options is null and correct_index is null)
  )
);

create table public.attempts (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  question_id text not null references public.questions,
  mode text not null check (mode in ('practice', 'mock')),
  mock_id uuid,
  earned numeric not null,
  possible numeric not null,
  created_at timestamptz not null default now(),
  constraint attempt_score check (possible > 0 and earned between 0 and possible)
);
create index attempts_user_created on public.attempts (user_id, created_at);

alter table public.topics enable row level security;
alter table public.questions enable row level security;
alter table public.attempts enable row level security;

revoke all on public.topics, public.questions, public.attempts from anon, authenticated;
grant select on public.topics, public.questions, public.attempts to authenticated;
grant insert on public.attempts to authenticated;
grant all on public.topics, public.questions, public.attempts to service_role;

create policy "signed-in users read topics" on public.topics
  for select to authenticated using (true);
create policy "signed-in users read published questions" on public.questions
  for select to authenticated using (published);
create policy "users read their own attempts" on public.attempts
  for select to authenticated using (user_id = (select auth.uid()));
create policy "users add their own attempts" on public.attempts
  for insert to authenticated with check (user_id = (select auth.uid()));

insert into public.topics (id, title, sort) values
  ('intro', 'Introduction to testing', 1),
  ('levels-types', 'Testing levels and types', 2),
  ('design', 'Test design techniques', 3),
  ('docs', 'Test documentation and bug reporting', 4),
  ('automation', 'Introduction to test automation', 5),
  ('playwright', 'Web automation with Playwright', 6),
  ('api', 'API testing', 7),
  ('agile', 'Agile, Scrum and QA', 8),
  ('cicd', 'CI/CD and QA in DevOps', 9),
  ('mobile', 'Mobile testing', 10),
  ('performance', 'Performance testing', 11),
  ('recap', 'Recap and risk-based decisions', 12);
