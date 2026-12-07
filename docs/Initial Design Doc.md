# Procountable: Initial Design Doc
---
**Status:** Draft v0.2, living document
**Last updated:** December 7, 2026

**Related artifacts:**
- [Whiteboard: rebuild plan](https://claude.ai/artifact/Rd46LWodTUogE5A4CRUxTS): flow, build phases, stack, guardrails
- [Mockups canvas](https://claude.ai/artifact/Jh8dV1DrfgidhhELfHaARD): Version 2 (top nav, current direction) and Version 1 (sidebar)
- [Whiteboard: new plan creation pipeline](https://claude.ai/artifact/B7UcWK4tP8atCts328y6kG): intake → outline → commit → background job
- [AI plan creation walkthrough](https://claude.ai/artifact/8pfcByHj5M7dq2kyUybX5F): step-by-step build record, milestones 1–7
- [[Drizzle setup + crash course]]: Drizzle how-to's/tips/cheatsheets
---
## 1. Purpose

Procountable helps people learn something new on a real timeline and holds them accountable for actually learning it.

The first version was a manual roadmap tracker: tracks, modules and weekly tasks with notes and links. It worked for organizing an 8-week interview-prep plan. But it left the hardest parts to the user: deciding _what_ to learn, breaking it down, finding good resources, and proving to yourself that you learned it.

The rebuild uses AI to cover those gaps:

1. **Plan:** turn a vague goal ("get comfortable with AWS") into a scoped plan with sections and a schedule that fits the user's available time.
2. **Teach:** for each section, provide a lesson plus real, verified resources.
3. **Practice:** generate quizzes, coding exercises, and small projects.
4. **Check:** run a short mastery interview before the next section unlocks.
5. **Keep on track:** a calendar, reminders, rescheduling when the user falls behind, and a redo queue for missed material.

**First real user:** me, preparing for software engineering interviews (algorithms, system design, full stack, DevOps). The app should be good enough to run my own prep on it.

---
## 2. Design principles

- **Plans fit real life.** Scope is based on _hours per week_ as well as duration. The AI should say plainly when a goal won't fit in the time given.
- **The user stays in control.** AI drafts, the user edits and commits. Nothing is locked in without review.
- **Learning is verified, not assumed.** Sections unlock through mastery checks. Skipping is allowed but logged.
- **Trustworthy AI output.** No invented links, no exercises with broken tests (see section 7).
- **The model proposes, code decides.** Zod checks the shape of every AI output, plain code checks the arithmetic, and buttons enable from app state, never from the model saying it's ready.
- **Encouragement, not guilt.** Falling behind triggers a rebalanced schedule, not a pile of overdue items.
- **Show the whole day.** The dashboard shows everything due today at once, without hiding sessions in a carousel.

---
## 3. Core learning flow

```
1. Describe goal       <--------------------|
   2. Intake chat                           |
      3. Draft plan                         |
         4. Learn                           |
            5. Practice                     |
               6. Mastery check             |
	                  |                     |
	                  |----> next section --|
```

1. **Describe goal:**
	- The user types what they want to learn or picks a topic from Discover.
2. **Intake chat:**
	- The AI asks about goals, what "done" looks like, current level, hours per week, study days and plan length. Chips cover the answers with a fixed shape.
3. **Draft plan:**
	- The AI proposes sections and a weekly schedule. The user edits, revises with a note, regenerates, or commits.
4. **Learn:**
	- An AI-written lesson plus verified real resources, with a tutor scoped to the section (tutor: v2).
5. **Practice:**
	- A quiz (v1). Coding exercises and small projects come later.
6. **Mastery check:**
	- A short interview scored against the section's objectives. The result is **pass**, **pass with gaps**, or **retry**. Until the interview is built (v2), this step is a **Complete section** button.

**Gating rules**
- Sections must be completed in order. *(built)*
- Practice must score at least **60%** to move on; quiz answers are graded on the server. *(built)*
- A **placement check** lets users test out of a section they already know. *(v2)*
- **Override** lets a user skip ahead anyway, when the plan allows it. The skip and its reason are logged on the section and shown on the plan. *(built)*
- Missed quiz questions, failed exercises, and mastery-check gaps go to the **redo queue**, which brings them back on a spaced schedule. *(v2)*

---
## 4. Features by phase

Status as of December 7, 2026: **(built)**, **(in progress)** or not started.

### v1: Core loop
- Intake chat → editable draft plan → commit (now a running plan) **(built)**
- Scope fitted to hours per week and timeline, checked in code **(built)**
- AI-written lessons + verified resources, generated in the background **(built)**
- Quizzes, with each question tagged by concept **(built)**
- Section gating + logged override, step progress, plan completion **(in progress)**
- Dashboard with "Today" and a week calendar from real schedule data
- Usage tracking and per-user limits on AI calls
- Pause / resume plans
- Email reminders (Resend)
- Deploy (host not yet chosen; not Vercel)
- Import an existing `roadmaps.json` (migrates the current 8-week plan)
	- **VOID** (for now)

### v2: Deeper practice
- Coding exercises with test-verified generation
- Text mastery interview + rubric scoring (replaces the placeholder Complete section button)
- Placement check to test out of sections
- Auto-reschedule ("Rebalance schedule") when behind
- Redo queue (spaced repetition)
- Section-scoped tutor chat
- Subscription tiers + usage caps

### v3: Extras
- Voice mastery interviews
- SMS reminders (Twilio)
- Discover topic suggestions
- Project briefs + AI review of a submitted repo
- Streaks and weekly summary

> The mockups show v1–v3 features together to explore the full experience. They are not a v1 spec.

---
## 5. Feature notes

### Intake and plan generation (built)
- **Chat first:** `/your-plans/new` starts a draft (`plan_drafts` row) and opens a full-width chat. The conversation is saved after every reply, so a draft can be left and reopened.
- **Structured intake:** the AI saves answers through an `updateIntake` tool into `{ goal, doneLooksLike, level, hoursPerWeek, studyDays, weeks }`. The system prompt is rebuilt each turn from what's saved, so the AI always knows what's missing. A deadline is converted to weeks and confirmed with the user.
- **Quick-reply chips** appear for the field being asked about (level, hours, days, length).
- **Draft my plan** appears only when code sees every field filled. The outline streams into a draft panel that moves beside the chat on desktop and below it on mobile.
- **The outline** is structured JSON validated against a Zod schema: name, goal, weeks, `fits` + `fitNote` (the AI says plainly when the goal won't fit), and sections (title, summary, week, minutes, 2–5 testable objectives).
- **Checks in code** after Zod: weeks match the request, every week has a section, no week goes over the hours budget. A failed check retries once, sending the problems back to the AI.
- **Editing:** rename a section inline, **Revise** with a note ("more hands-on practice"), or Regenerate from scratch.
- **Plan rules** are set before commit: mastery interview (on/off), reminder time (on/off + time), allow skipping (logged).
- **Commit** saves the plan, its sections and the full schedule in one transaction, and can't create duplicates on a double click.

### Lessons and resources (built)
- Each section's lesson, resources and quiz are generated by a **background job** (Inngest), not during a page request.
- **Just in time:** sections 1 and 2 are generated at commit. When a section is completed, the next two are queued, so the next lesson is ready before the user gets there. Abandoned plans don't pay for lessons nobody reads.
- **Resources come from a search API (Tavily), never from the model's memory.** The server checks that each link resolves, and the AI picks results **by number** from that checked list, so it can't invent a URL.
- Lessons are blocks (heading, paragraph, code, tip), tailored to the plan, the section's objectives and the user's level.
- Resource types: video, article, docs, practice.
- The section page shows "Preparing your lesson…" until content is ready, with a retry if generation fails.

### Practice: can AI generate this? Yes, with safeguards

| Type                 | Reliability             | How                                                                                                                                                                                                                                                                     |
| -------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Quizzes** (built)  | High                    | Structured JSON: question, 4 options, answer index, explanation, concept tag. Code assigns the option and answer ids, so they can't mismatch. Answers are graded and saved on the server.                                                                                |
| **Coding exercises** | Good, with verification | The AI generates the prompt, a reference solution, and tests. **Run the reference solution against the tests before the user sees the exercise**, and regenerate on failure. Run code with Sandpack or Pyodide in the browser, or Judge0 or Piston for other languages. |
| **Small projects**   | Brief + review only     | The AI writes a spec with acceptance criteria. The user submits a repo link or write-up, and the AI reviews it against a rubric. The AI can't verify that the project runs.                                                                                             |

### Mastery check
- A short interview (about 10 minutes) on the section's objectives. Text first, voice later.
- Scored with a rubric for each objective: **Strong / Solid / Gap**.
- Outcome: **pass**, **pass with gaps** (unlocks the next section, sends gaps to the redo queue), or **retry**.
- The tutor and notes are hidden while the check is running.
- The result screen shows the rubric and the part of the transcript where a gap showed up.
- Can be turned off per plan (`rules.masteryCheck`). Then passing the quiz completes the section.
- **Until v2:** the Check step lists the objectives and a **Complete section** button.

### Scheduling and accountability
- **Built:** the schedule is created at commit by plain code, not the AI. Each section's time splits 50/30/20 across Learn, Practice and Check, spread over the user's study days with an equal daily cap. Dates use the user's time zone, so "today" is right even late in the evening. Finishing a step marks its sessions done.
- A week calendar on the dashboard, color-coded by plan.
- **Rebalance schedule:** when sessions are missed, spread them across the coming weeks and keep the end date if possible.
- Streak counter.
- Reminders: email in v1, SMS in v3, both opt-in.

### Discover
- A free-text "What do you want to learn next?" box that starts the intake chat.
- "Pairs with your plans" suggestions (e.g. Terraform for someone learning AWS).
- A browsable topic grid with category filters.
- Start from a **curated topic list** to save tokens. AI-generated suggestions can come later.

### Monetization
- Subscription-based, since AI usage has a real cost.
- Tiers cap active plans and mastery checks per month. A free tier might allow 1 active plan.
- Clerk for auth. Clerk offers billing built on Stripe; confirm it fits the tier structure, otherwise use Stripe directly.

---
## 6. UI and screens

### Visual direction
- **Bold and energetic**, light mode, desktop web first.
- Electric violet primary (`#5B3DF5`), sunny yellow (`#FFD43B`) and coral (`#FFE3D6` / `#FF7A45`) accents, mint for success, on a pale lavender background (`#F4F2FB`).
- Type: **Space Grotesk** for headings, **Inter** for body text, JetBrains Mono for code.
- Rounded cards (about 20–24px radius), 44px minimum touch targets, colors chosen to pass contrast checks.
- Each plan gets a color that stays the same across the calendar, cards, and session rows.

### Navigation (current direction: Version 2)
- **Top nav:** logo, then **Dashboard**, **Your plans**, **Discover**. On the right: streak, **New plan** button, and an avatar menu (settings, subscription).
- No "Current lesson" in the nav. There can be several lessons a day across plans, so lessons are reached from the dashboard or a plan, with breadcrumbs (Your plans › Plan › Section).
- Practice and mastery checks live **inside the section page**, not in a separate nav item.
- *The built app currently uses the Version 1 sidebar layout.*

### Screens

|Screen|Purpose and key elements|
|---|---|
|**Dashboard**|Greeting; **Today**: a summary line (sessions, time, plans), a large **Up next** card with the section's Learn → Practice → Check progress, an **Also today** list with Start buttons, and an optional redo-queue row; stat tiles; week calendar; active plan cards.|
|**Your plans**|Active / Paused / Completed tabs. Each plan card shows progress, current section, stats (checks passed, redo queue, hours per week), and on track / behind status. Behind plans show a **Rebalance schedule** prompt. Completed plans show their final mastery results. A "Start a new plan" card.|
|**Discover**|Search hero that starts the intake chat, "Pairs with your plans", topic grid with category filters.|
|**New plan (intake)** *(built)*|Starts as a full-width chat with chips. Once drafting starts, the chat moves left and a live plan draft streams in on the right (below on mobile): stats, fit warning, editable sections, plan rules, Commit / Revise / Regenerate.|
|**Section page** *(built, check step placeholder)*|Three-step stepper: **Learn → Practice → Mastery check**, with later steps locked until earlier ones are finished on the server. Learn: the lesson. Practice: quiz with instant feedback, 60% to pass. Check: objectives + Complete section (interview in v2). "Preparing your lesson…" while content generates. Skip (logged) when the plan allows it. Side rail: resources and section tutor (hidden during the check).|
### Version 1 (sidebar, kept for reference)
A left sidebar with Dashboard, New plan, Current lesson, Practice & checks, Discover, Settings, and a plan-usage card. The quiz and mastery check were a separate screen. Version 2 replaced it because the top nav suits a small number of destinations and works better with several plans running at once.

---
## 7. AI reliability and cost

### Guardrails
- **Verified exercises:** the reference solution must pass its own tests before an exercise ships.
- **Real resources only:** links come from a search API, are checked before display, and the model picks them by index. *(built)*
- **Structured output:** every generation is validated against a Zod schema. Plan outlines get one retry with feedback; background steps retry automatically. *(built)*
- **Checks in code:** arithmetic and dates (weekly budget, week numbers, schedules) are checked or computed in code, never trusted to the model. *(built)*
- **Schema limits only where output would break the app.** Length is asked for in the prompt; a too-tight limit just causes paid retries.
- **Rubric-based grading:** mastery scoring is tied to explicit objectives for each section, so results can be explained.

### Cost control
- Cheaper, faster models for quizzes, picking resources, grading, and reminders. A stronger model for intake, plan outlines and lessons. *(built)*
- Cache generated lesson content for each section so revisits cost nothing. *(built: stored on the section)*
- Generate section content just in time, two sections ahead, instead of the whole plan at commit. *(built)*
- The plan outline streams during the request (it's small and the user is watching); section content runs as a background job. *(built)*
- Prompt caching where available.
- Usage tracking (`ai_usage`) and caps for each tier.

---
## 8. Tech stack

| Layer           | Choice                                                          | Notes                                                                          |
| --------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| App             | Next.js 16 (App Router) + TypeScript                            | `proxy.ts` for middleware; async `params`                                      |
| UI              | Tailwind + shadcn/ui + lucide                                   | shadcn is built on Radix, already used in v1                                   |
| Backend         | Next.js routes + server actions                                 | Consider separate backend if issues with long AI jobs, Running user code occur |
| Database        | Postgres (Supabase + Drizzle 1.0 RC)                            | use [[Drizzle setup + crash course]] for reference                             |
| Auth + billing  | Clerk (+ Stripe if needed)                                      |                                                                                |
| AI              | Vercel AI SDK 7 + Zod structured output, via Vercel AI Gateway  | One key for all providers. Sonnet 5.5 for intake/outline/lessons, Haiku 5.5 for quizzes/resources |
| Background jobs | Inngest (v4 SDK)                                                | Section content now; reminders and redo queue later                           |
| Email / SMS     | Resend now, Twilio later                                        | US SMS requires carrier (A2P 10DLC) registration                               |
| Code exercises  | Monaco + Sandpack/Pyodide, or Judge0/Piston                     |                                                                                |
| Resources       | Tavily search (`@tavily/core`) + link check                     | Basic search depth (1 credit)                                                  |
| Hosting         | TBD (not Vercel)                                                | Railway, Render or Fly.io are options                                          |
| Voice (v3)      | TBD (Vapi)                                                      |                                                                                |
| Calendar        | FullCalendar or a custom week view                              | A custom view is probably simpler                                              |

---
## 9. Data model

Lesson content and quizzes are stored as JSON columns on `sections` rather than separate tables. User activity (attempts, schedule) has its own tables.

### Schema (built)
- **plans**: owner (`userId`), name, color, lifecycle (active / paused / completed), schedule status, goal, start/end date, hours per week, study days, time zone, paused/completed dates, rules (mastery check, reminder time, allow skipping)
- **sections**: plan, number, title, summary, week, minutes, status (done / current / locked), current step, objectives, lesson, resources, quiz, content status (pending / generating / ready / failed) + error, skipped at + skip reason
- **plan_drafts**: owner, status (intake / outlined / committed / abandoned), chat messages, intake, outline, plan (after commit)
- **quiz_attempts**: user, section, question, choice, correct
- **schedule_entries**: user, plan, section, date, minutes, step, done
- **mastery_checks**: rubric, transcript, outcome *(table exists, used in v2)*
- **redo_items**: concept, prompt, next review date *(table exists, used in v2)*

### Still to add
- **ai_usage**: user, kind of call, model, input/output tokens, time. A usage check before each AI call, so caps are enforced on the server, not just in the UI.
- **User settings**: reminder preferences and subscription tier (time zone currently lives on each plan).

Import target (void for now): the existing `roadmaps.json` (roadmap → tracks → modules → tasks with `week`, `notes`, `links`, `status`).

---
## 10. Open questions
- ~~Model provider(s) and which model handles which job~~ Resolved: AI Gateway; Sonnet 5.5 for intake, outlines and lessons; Haiku 5.5 for quizzes and resource picks.
- ~~Whether the mastery interview can be turned off per plan~~ Resolved: yes, a plan rule.
- Pricing and tier limits (free tier size, plan and check caps)
- Placement check format: a quiz, a short interview, or both?
- How "Rebalance schedule" decides what moves (keep the end date vs. extend it)
- Voice provider for v3 mastery interviews
- Mobile: responsive web first, or a native app later?
- Discover: when to move from a curated list to AI suggestions
- Hosting provider (not Vercel)
- Is 60% the right quiz pass mark, and should it vary by level?

---
## 11. Decision log

| Date       | Decision                                                                                            |
| ---------- | :-------------------------------------------------------------------------------------------------- |
| 11-11-2026 | Rebuild Procountable as an AI-driven learning-plan app (previously a manual roadmap tracker)        |
| 11-11-2026 | Phase the build v1 / v2 / v3 as above; voice and SMS deferred                                       |
| 11-11-2026 | Visual direction: bold and energetic, light mode, desktop first                                     |
| 11-11-2026 | Top nav (Dashboard / Your plans / Discover) replaces the sidebar                                    |
| 11-11-2026 | Practice and mastery check live inside the section page as Learn → Practice → Check                 |
| 11-11-2026 | Today shows all sessions (Up next + Also today) instead of a carousel                               |
| 11-13-2026 | Implemented Database with Supabase and using Drizzle as an ORM                                      |
| 11-13-2026 | Decided on initial database schemas and everything is documents in [[Drizzle setup + crash course]] |
| 11-23-2026 | Intake is chat first (no form), with a structured intake saved by a tool and chips for fixed answers |
| 11-23-2026 | Outline streams during the request; section content is a background job, generated just in time    |
| 11-23-2026 | Schedule entries are built in code at commit, not by the AI                                         |
| 11-23-2026 | Use Vercel AI Gateway for models (one key, no markup)                                               |
| 11-23-2026 | Not hosting on Vercel; Inngest for background jobs                                                  |
| 11-24-2026 | Intake runs on Sonnet; a smaller model skipped saving fields                                        |
| 11-30-2026 | Plans store study days and time zone; dates computed in the user's time zone                        |
| 12-01-2026 | Tavily (`@tavily/core`, basic depth) for resource search; the model picks results by index          |
| 12-02-2026 | Quizzes graded on the server; 60% to pass practice                                                  |
| 12-02-2026 | Mastery check is a placeholder Complete section button until the v2 interview                       |
| 12-02-2026 | Skips are logged on the section (`skippedAt`, `skipReason`), not a separate table                   |
| 12-02-2026 | Next two sections are queued for generation whenever a section completes                            |
