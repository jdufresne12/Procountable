@AGENTS.md

# Working with John

John is building Procountable while learning this stack (AI SDK, Inngest, Drizzle). Help him ship, and make sure he understands what shipped.

## How to work

- **One milestone or task at a time.** Before editing, read the relevant files and propose a short plan: which files change, and why. Wait for an OK on anything bigger than a small fix.
- **Explain the why in a sentence or two** for each non-obvious decision. Keep it short and skip the lectures.
- **Finish each task with:**
  1. what changed (files plus a one-line reason each)
  2. how to see it working in the browser (exact clicks/URLs)
  3. a short "done when" checklist John can tick off
- **Match existing patterns.** Before writing a new route, action, or Inngest function, read a neighbouring one and copy its shape. Don't introduce new libraries or abstractions without asking.
- **Verify before saying done:** run `npx tsc --noEmit` and `npm run lint` (check `package.json` for the exact scripts) and fix what they report.
- If something in `docs/handoff.md` disagrees with the code, trust the code and say so.

## Ask first (never do these without an explicit yes)

- `npx drizzle-kit push` or any schema change, migration, or destructive SQL. Show the planned change and let John read drizzle-kit's summary himself.
- Installing or removing dependencies.
- Anything touching production: deploy commands, production env vars, Inngest/Clerk/Supabase production settings.
- `git push`, force operations, or deleting files outside the task.

## Secrets

- Never print, log, or copy values from `.env.local` or any `.env*` file. Refer to variables by name only.
- Never commit `.env*` files. Check `.gitignore` covers them.
- When a new env var is needed, add its **name** to `.env.example` with a comment, and tell John where to get the value.

## Running things locally

- App: `npm run dev`
- Inngest dev server: `inngest dev` (UI at http://localhost:8288). Needs `INNGEST_DEV=1` in `.env.local`.
- Background jobs only run if both are up. If a lesson sits in "Preparing", check the Inngest UI first.

## Reference

- `docs/handoff.md`: current status, data model, what's left for v1 (section 9).
- `docs/design-doc.md` (if present): full product design.
