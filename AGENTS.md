<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Procountable

An AI-driven learning-plan app. A user describes what they want to learn, an intake chat gathers details, the AI drafts a plan of **sections** on a weekly schedule, and the user edits and commits it. Each section runs **Learn → Practice → Mastery check** (AI-written lesson with verified resources, a server-graded quiz, then a placeholder check until v2). Full status and history: `docs/handoff.md`.

## Stack (versions matter: don't use older APIs)

- **Next.js 16** App Router, React 19, TypeScript. `params`/`searchParams` are Promises; use the generated `PageProps<"/route">` and `RouteContext<"/route">`. Middleware lives in **`proxy.ts`** (not `middleware.ts`).
- **Tailwind 4**, shadcn (base-nova), `lucide-react`.
- **Clerk 7**. Get the user with `requireUserId()` from `@/lib/server/auth`.
- **Postgres on Supabase + Drizzle 1.0 RC** (`drizzle-orm@rc`, `drizzle-kit@rc`): postgres.js driver with `prepare: false`, `snakeCase.table`, `defineRelations`, object-filter `db.query`.
- **AI SDK 7** (`ai`, `@ai-sdk/react`) through **Vercel AI Gateway**. Model ids live only in `lib/ai/models.ts` (`planner`, `writer`, `fast`). `generateObject`/`streamObject` are deprecated: use `generateText`/`streamText` with `output: Output.object({ schema })`.
- **Inngest v4**: `createFunction({ id, triggers: { event } }, handler)`. Served at `/api/inngest`.
- **Tavily** (`@tavily/core`) for resource search, `searchDepth: "basic"`.
- **Zod 4** (`z.uuid()` etc.) wherever input crosses a boundary.
- Hosting: **not Vercel**.

## Where things are

- `app/your-plans/new`: intake chat + streamed outline + commit (`startDraft`, `saveOutline`, `updateOutlineSection`, `commitDraft`).
- `app/api/chat`: intake chat route (`updateIntake` tool, history loaded server-side from `plan_drafts`, saved in `onEnd`).
- `app/api/drafts/[draftId]/outline`: streams the outline.
- `app/your-plans/[planId]/section/actions.ts`: `finishLearn`, `submitAnswer`, `finishPractice`, `finishCheck`, `skipSection`, `retrySectionContent`.
- `lib/plans/progress.ts`: `Step`, `PASS_SCORE`, `scoreQuiz` (pure).
- `lib/server/*`: server-only data access (`progress.ts`, `auth.ts`, ...).
- `lib/ai/models.ts`: model ids.
- Inngest function `generate-section`: search → check links → model picks resources by index → lesson → quiz → save.
- `components/lesson/`: `LessonFlow`, `Quiz`, `useAction`, `PreparingLesson`.
- `types/index.d.ts`: global ambient types (`LessonBlock`, `LessonResource`, `QuizQuestion`, ...).

## Data model (summary)

`plans` (text id, `userId`, `lifecycle` active/paused/completed, `startDate`/`endDate` as `YYYY-MM-DD` strings, `studyDays` jsonb, `timezone`, `rules` jsonb `{ masteryCheck, reminderTime, allowSkipping }`), `sections` (`status` done/current/locked, `currentStep` learn/practice/check, `contentStatus` pending/generating/ready/failed, `lesson`/`resources`/`quiz` jsonb, `skippedAt`/`skipReason`), `plan_drafts`, `quiz_attempts`, `schedule_entries`. `mastery_checks` and `redo_items` exist but are unused (v2).

## Rules (follow these in every change)

1. **Every route and server action:** `requireUserId()` → Zod parse (input is `unknown`; server actions are public endpoints) → ownership check. Every query filters by `userId`.
2. **Background jobs have no session.** Pass `userId` in the event. Send events **after** the transaction commits.
3. **The model proposes, code decides.** Zod for shape, plain TypeScript for arithmetic and rules. UI state (e.g. enabling a button) comes from code, never from the model saying "ready". The model never writes URLs; it picks resources by index.
4. **Schema limits only stop output that would break the app.** Ask for length in the prompt, not with tight `.max()` values.
5. **No AI date math.** Schedules come from the pure `buildSchedule()`. Dates are `YYYY-MM-DD` strings handled in UTC (`addDays`, `weekdayOf`); "today" is `todayIn(timezone)`.
6. **State moves are conditional updates** (`where status = <from>` / `where currentStep = <from>`), so double clicks and races do nothing.
7. **Inngest step results must be JSON.** Return plain values; make every step safe to repeat.
8. **`import "server-only"`** at the top of every `lib/server/*` file.
9. After a progress action, `revalidatePath(\`/your-plans/${id}\`, "layout")`and`revalidatePath("/")`.

## Known gotchas

- jsonb merge in SQL: `${JSON.stringify(patch)}::text::jsonb`. Plain `::jsonb` double-encodes with postgres.js and `||` builds an array.
- `useChat` / fetch URLs need a leading slash (`/api/chat`), otherwise they resolve relative to the current page.
- `onEnd` in the chat route can run after the browser disconnects: pass `userId` in, don't call auth inside it.
- `/api/inngest` must stay public in `proxy.ts`.
- The intake needs Sonnet (`planner`); smaller models skip saving fields.
- `lib/utils.ts` exports `cn` from the npm package `cn`, not `clsx` + `tailwind-merge`. Check that it merges Tailwind classes before relying on it.
- `Navlinks.tsx` uses `${isInside && "bg-slate-100"}`, which outputs the class `false`. Use a ternary.
