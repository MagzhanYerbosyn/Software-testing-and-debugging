# Redesign: design

Status: approved in conversation, 2026-12-23

**Intent:** the site works but is mostly lists and text. Give it a clear look built
on one idea from the course, a test run: every question is a check that passes or fails.

**Screens**
- Home: topic cards with accuracy and coverage. The weakest topic and the mock exam lead.
- Practice: a strip that fills as you answer, lettered options, an explanation panel,
  keys 1-4 and Enter.
- Mock exam: one question at a time with a numbered grid. On phones the grid sits behind a button.
- Progress: overall score, then a bar per topic, weakest first.
- Look: calm neutral background, one accent, green and red only for right and wrong,
  light and dark.

**Non-goals:** no change to sign-in, saved results, questions or scoring.

**Approaches:** Tailwind CSS alone (picked: few standard components, small bundle);
antd (heavier, looks like an admin panel); both (two styling systems to maintain).

**Builder's calls:** Onest typeface, self-hosted, because it covers Cyrillic and Kazakh.
A partly correct long answer is a half-filled mark. The current mock question is stored
with the exam so a reload returns to it. Finish stays visible next to the timer.
