# Testing Final Prep

A practice site for the Software Testing and Debugging final: questions by topic, timed mock exams, and progress by topic. React and Vite in the browser, Supabase for Google sign-in and data, hosted on Vercel. All on free plans.

## Run it

```sh
npm install
cp .env.example .env.local   # then fill it in, see below
npm run dev                  # http://localhost:5173
npm test
```

## Set it up once

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor**, paste all of `supabase/migrations/0001_init.sql`, and run it once.
3. Copy the project URL, the publishable key and a secret key from the project's API settings into `.env.local`.

The secret key bypasses all access rules. Keep it in `.env.local`, and never add it to Vercel.

### 2. Google sign-in

1. In Supabase, open the Google provider under **Authentication** and copy the callback URL shown there.
2. In [Google Cloud Console](https://console.cloud.google.com), create a project and set up its OAuth consent screen for external users.
3. Create an OAuth client of type **Web application** and add the callback URL as an authorised redirect URI.
4. Paste the client ID and client secret into Supabase and enable the provider.
5. Publish the consent screen. While it is in testing mode, only the test users you list can sign in.

### 3. Vercel

1. Push the repository to GitHub. Commit files by name and avoid `git add -A` in the parent folder: it would add `endterm/`, which holds the exam answers, and the lecture slides.
2. Import the repository at [vercel.com](https://vercel.com).
3. Set **Root Directory** to `final_prep`.
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` as environment variables, then deploy.
5. In Supabase, under **Authentication > URL Configuration**, set the Site URL to the live address and add `http://localhost:5173` to the redirect URLs.

Anyone with the link and a Google account can sign in.

## Questions

Questions live in `content/`, which git ignores, and in the database. They are never part of the site's code, so only signed-in users can read them.

```sh
npm run content -- parse            # exam file -> content/exam.json
npm run content -- review           # writes content/review.md with the answers marked
npm run content -- import           # sends content/*.json to Supabase; new questions stay hidden
npm run content -- publish exam     # shows the 20 original questions
npm run content -- publish design   # shows one topic
npm run content -- publish all
```

To fix a question, edit it, then run `review` and `import` again. Published questions stay published, and nobody loses results.

- **New questions** (ids starting with `w`): edit `content/src/week-NN.txt`, then run `python3 content/src/build.py`. That rebuilds every `content/week-NN.json`, so do not edit those files by hand.
- **Original questions** (ids starting with `exam`): edit the exam file and run `parse`, which overwrites `content/exam.json`.

Keep a backup of `content/`, because git does not have one.

## If the site cannot load questions

Free Supabase projects pause after about a week without visitors. Open the project in the Supabase dashboard and resume it.
