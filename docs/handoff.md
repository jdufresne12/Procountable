# Procountable: Handoff Notes

**Last updated:** December 7, 2026
**Purpose:** pick up development in a fresh chat. Read this first, then the design doc (`claude/procountable-design-doc.md` in this project) for the full product design.

**How John likes to work:** he's learning this stack (AI SDK, Inngest, Drizzle) while building. Work in small milestones that each end with something visible in the browser: explain *why*, give complete code, list experiments to run, a troubleshooting table and a "done when" checklist. The step-by-step walkthrough doc (link at the bottom) is the running record. Add new milestones there in the same format, one at a time, written in full only once the previous one is finished, and matched to his actual code. Ask him to paste files you haven't seen instead of guessing their shape.

---

## 1. What Procountable is

An AI-driven learning-plan app. A user describes what they want to learn. An intake chat gathers the details, then the AI drafts a plan of **sections** on a weekly schedule. The user edits it and commits. Each section runs **Learn → Practice → Mastery check**: an AI-written lesson with verified resources, a quiz, then (in v2) a short rubric-scored interview. Skipping is optional per plan, and logged. Subscription-based later.

First real user: John, preparing for software engineering interviews.

---

## 2. Status at a glance

| # | Milestone | Status |
|---|---|---|
| 0 | Database (Supabase + Drizzle), seeded; pages read from the DB | Done |
| 1 | AI hello world (route handler, `streamText`, `useChat`, AI Gateway) | Done |
| 2 | Save the chat (`plan_drafts`, messages saved in `onEnd`) | Done |
| 3 | Intake interviewer (`updateIntake` tool, chips, live intake) | Done |
| 4 | Streamed outline on `/your-plans/new` (`Output.object` + `useObject`, checks, retry, edit/revise) | Done |
| 5 | Commit (transaction: plan + sections + schedule; idempotent; time-zone-safe dates) | Done |
| 6 | Inngest background job: section resources, lesson and quiz; "Preparing" screen with retry | Done |
| 7 | Finish the learning loop (step progress, server-graded quiz, unlock next, queue two ahead, logged skip, plan completion) | **In progress**: server code written; `LessonFlow`/`Quiz` rewired Dec 2. Confirm every item on its "done when" list before moving on. |

---

## 3. Stack and versions

- **Next.js 16** (App Router), **React 19**, TypeScript. `params`/`searchParams` are Promises; use the generated `PageProps<"/route">` and `RouteContext<"/route">`. Middleware file is `proxy.ts`. `AGENTS.md` says to check `node_modules/next/dist/docs/` before using Next APIs.
- **Tailwind 4**, shadcn (base-nova), `lucide-react`
- **Clerk 7**. Auth helper: `requireUserId()` from `@/lib/server/auth`.
- **Postgres on Supabase + Drizzle 1.0 RC** (`drizzle-orm@rc`, `drizzle-kit@rc`): `postgres` (postgres.js) driver with `prepare: false`, `snakeCase.table`, `defineRelations`, object-filter `db.query`. Schema changes go out with `npx drizzle-kit push` (read the summary before confirming).
- **AI SDK 7** (`ai`, `@ai-sdk/react`) through **Vercel AI Gateway** (`AI_GATEWAY_API_KEY`). Model strings like `"anthropic/claude-sonnet-5.5"`, all in `lib/ai/models.ts`: `planner` and `writer` = Sonnet 5.5, `fast` = Haiku 5.5. `generateObject`/`streamObject` are deprecated: use `generateText`/`streamText` with `output: Output.object({ schema })`.
- **Inngest v4 SDK** (`inngest`): `createFunction({ id, triggers: { event } }, handler)`, `INNGEST_DEV=1` in `.env.local`, dev server via the `inngest` CLI (`inngest dev`, UI at :8288). App is **not** hosted on Vercel; hosting is still to be chosen.
- **Tavily** (`@tavily/core`, `TAVILY_API_KEY`) for resource search, `searchDepth: "basic"`.
- **Zod 4** (`z.uuid()` etc.) everywhere input crosses a boundary.

---

## 4. How new plans are created (built)

1. `/your-plans/new` → **Start** (server action `startDraft`) creates a `plan_drafts` row and redirects to `?draft=<id>`.
2. **Intake chat** (full width): `POST /api/chat`. The browser sends only the newest message plus the draft id; the server loads history from the row, validates with `validateUIMessages`, and saves everything in `onEnd` (with `consumeStream()`). The system prompt is rebuilt each request from the saved intake. The model saves answers through the **`updateIntake` tool** (`stopWhen: isStepCount(5)`). Chips show for the first missing field. Intake fields: `goal, doneLooksLike, level, hoursPerWeek, studyDays, weeks`.
3. When *code* says nothing is missing, **Draft my plan** appears → `POST /api/drafts/[draftId]/outline` streams an outline (`Output.object` + `createTextStreamResponse`), read on the client by `useObject`. The panel moves beside the chat (below on mobile).
4. On finish, the client calls `saveOutline` (server action): Zod + `checkOutline` (weeks, minutes per week ≤ budget, week numbers). If a check fails, it **retries once** with the problems as `feedback`. Pencil edits use `updateOutlineSection`; **Revise** sends a note plus the previous outline.
5. **Commit** (`commitDraft`): one transaction inserts `plans`, `sections` (section 1 `current`/`learn`, rest `locked`) and `schedule_entries` from `buildSchedule()`, then claims the draft **last** with a conditional update (`where status = 'outlined'`), so a double click can't make two plans. Start date = `todayIn(timezone)` from the browser's time zone. After the transaction, queue sections 1 and 2 for generation, then redirect.
6. **Inngest `generate-section`**: load → mark generating → search (2 Tavily queries) → check links → model picks resources **by index** (it never writes a URL) → lesson (`writer`) → quiz (`fast`; code assigns ids from `answerIndex`) → save with `contentStatus: "ready"`. `retries: 3`, `onFailure` marks `failed`, per-user concurrency 2, exits early if already `ready`.
7. Section page shows **`PreparingLesson`** (polls with `router.refresh()` every 3s) until ready; Retry / "Generate lesson" via `retrySectionContent`.

## 5. Learning loop (milestone 7, in progress)

- `lib/plans/progress.ts`: `Step`, `PASS_SCORE = 0.6`, `scoreQuiz` (latest answer per question wins).
- `lib/server/progress.ts` (not actions): `getSectionForProgress`, `advanceStep(from, to)` (conditional update, also marks that step's schedule entries done), `completeSection` (transaction: done → unlock next → queue the next **two** sections if pending/failed → or complete the plan with `completedOn`), `recordAnswer`, `getQuizScore`.
- `app/your-plans/[planId]/section/actions.ts`: `finishLearn`, `submitAnswer`, `finishPractice` (blocks under 60%), `finishCheck` (**placeholder** until the mastery interview), `skipSection` (only if `rules.allowSkipping`; sets `skippedAt`/`skipReason`). Each re-checks auth, plan active, section current, and step. All call `revalidatePath(/your-plans/[id], "layout")` and `"/"`.
- Client: `components/lesson/useAction.ts`; `LessonFlow` derives tab locks from `section.currentStep`; the page keys `LessonFlow` with `${plan.id}-${section.number}-${content.currentStep ?? "done"}` and passes `masteryCheck`. `Quiz` records each pick with `submitAnswer` in the background.

---

## 6. Data model (current)

- **`plans`**: text `id`, `userId` (Clerk), `name`, `color`, `lifecycle` (active/paused/completed), `schedule` (on-track/behind), `daysBehind`, `goal`, `startDate`/`endDate` (`date` strings), `hoursPerWeek`, `studyDays` (jsonb `Weekday[]`), `timezone`, `pausedOn`, `completedOn`, `rules` (jsonb `PlanRules`: `masteryCheck`, `reminderTime` "HH:MM" or null, `allowSkipping`), timestamps
- **`sections`**: uuid `id`, `planId`, `number` (unique per plan), `title`, `summary`, `week`, `minutes`, `status` (done/current/locked), `currentStep` (learn/practice/check, current only), `objectives`, `lesson` (jsonb `LessonBlock[]`, null until generated), `resources`, `quiz` (jsonb), `contentStatus` (pending/generating/ready/failed), `contentError`, `skippedAt`, `skipReason`, timestamps
- **`plan_drafts`**: uuid `id`, `userId`, `status` (intake/outlined/committed/abandoned), `messages` (jsonb `UIMessage[]`), `intake` (jsonb `Partial<Intake>`), `draft` (jsonb `Outline`), `planId` (set on commit), timestamps
- **`quiz_attempts`**: `userId`, `sectionId`, `questionId`, `choiceId`, `correct`, `createdAt`
- **`schedule_entries`**: `userId`, `planId`, `sectionId`, `date`, `minutes`, `done`, `step`
- **`mastery_checks`**, **`redo_items`**: exist in the schema, not used yet (v2)

Global ambient types live in `types/index.d.ts` (`LessonBlock`, `LessonResource` with `kind` video/article/docs/practice and `meta`, `QuizQuestion` with `options[{id,text}]` + `answerId`, etc.).

---

## 7. Conventions to keep

- **Every route and action:** `requireUserId()` → Zod → ownership (every query filters by `userId`). Server actions are public endpoints, so their input arrives as `unknown`.
- **Background jobs have no user session.** Functions take `userId` explicitly; the event carries it. Send events **after** a transaction commits.
- **The model proposes, code decides.** Zod for shape, plain TypeScript for arithmetic (`checkOutline`), a button enables from code state, never from the model saying "ready".
- **Schema limits only stop output that would break the app.** Ask for length in the prompt (a `.max(20)` on lesson blocks caused repeated retries; it's now `.max(40)` + "aim for 10–20 blocks").
- **No AI date math for schedules.** `buildSchedule()` is a pure function (50/30/20 learn/practice/check split, equal daily cap across study days). Dates are `YYYY-MM-DD` strings handled in UTC (`addDays`, `weekdayOf`); "today" is `todayIn(timezone)`.
- **State moves are conditional updates** (`where status/currentStep = <from>`), so double clicks and races do nothing.
- **Inngest step results are JSON.** Return plain values from steps; keep each step safe to repeat.
- `server-only` at the top of every `lib/server/*` file.

## 8. Gotchas already hit

- jsonb merge in SQL must be `${JSON.stringify(patch)}::text::jsonb`. With plain `::jsonb`, postgres.js JSON-encodes the string again and `||` builds an array.
- A relative `api: "api/chat"` in `useChat` posts to `/dev/api/chat`. Always use a leading slash.
- `onEnd` can run after the browser disconnects: pass `userId` in instead of calling auth inside it.
- The `inngest` CLI install script puts the binary in the current folder; it was moved to `/usr/local/bin`.
- `/api/inngest` must be public in `proxy.ts`.
- The intake was more reliable on Sonnet than on a smaller model (it skipped saving fields).

---

## 9. What's left for v1 (suggested order)

1. **Finish milestone 7** and tick its "done when" list. Also: map `note` → `meta` in `toResources` (the resource subtitle is blank otherwise), and add `"docs"` to the resource `kind` enum if wanted. Show a "Skipped" badge on the plan page.
2. **Dashboard on real data:** Today (Up next + Also today) and the week calendar from `schedule_entries`, plan colors, marking a session done.
3. **Safety before anyone else uses it:** protect routes in `proxy.ts` with `createRouteMatcher` + `auth.protect()` (skip `/sign-in`, `/api/inngest`); an `ai_usage` table recording tokens per call; simple per-user limits on drafts, regenerations and section generation.
4. **Pause / Resume** plans (server actions; `pausedOn`). Actions already refuse progress on non-active plans.
5. **Email reminders:** an Inngest scheduled function that finds plans with `rules.reminderTime` due in each plan's `timezone` on study days, and sends through Resend.
6. **Deploy:** choose a non-Vercel host (Railway, Render or Fly.io are common for Next.js), production Supabase, Inngest production keys and app URL (follow Inngest's deploy guide), env vars.
7. *(Deferred / void for now)* Import of the old `roadmaps.json`.

v2 after that: text mastery interview + rubric (replaces `finishCheck`), redo queue from quiz misses, Rebalance schedule, section tutor chat, placement check, subscription tiers.

## 10. Loose ends

- `lib/utils.ts` exports `cn` from the npm package `cn`, not `clsx` + `tailwind-merge`. Check it merges Tailwind classes before relying on shadcn components.
- Sidebar has no mobile drawer yet.
- `redoQueue.href` on the dashboard points to a plan page; there's no `/redo` page.
- `Navlinks.tsx` has `${isInside && "bg-slate-100"}`, which outputs the class `false`. Use a ternary.
- Don't ship `.env.local`; rotate any key that was ever shared.

---

## 11. Related artifacts

- **Step-by-step walkthrough (milestones 1–7, the running record):** https://claude.ai/artifact/8pfcByHj5M7dq2kyUybX5F
- **Whiteboard: new plan creation pipeline:** https://claude.ai/artifact/B7UcWK4tP8atCts328y6kG
- **Whiteboard: rebuild plan:** https://claude.ai/artifact/Rd46LWodTUogE5A4CRUxTS
- **Mockups canvas:** https://claude.ai/artifact/Jh8dV1DrfgidhhELfHaARD
- **Drizzle crash course:** https://claude.ai/artifact/QAjwo51sjQf2Bbr5NGK5tp
- **Design doc:** `claude/procountable-design-doc.md` in this project
