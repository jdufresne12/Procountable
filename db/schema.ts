import {
    boolean, date, index, integer, jsonb, pgEnum,
    snakeCase, text, timestamp, unique, uuid
} from "drizzle-orm/pg-core"
import type { UIMessage } from "ai"
import type { Intake } from "@/lib/ai/intake"
import type { Outline } from "@/lib/ai/outline"
import { Weekday } from "@/lib/dates"
import { PlanRules } from "@/lib/plans/rules"

// _______ ENUMS _______
export const draftStatus = pgEnum("draft_status", ["intake", "outlined", "committed", "abandoned"])
export const masteryOutcome = pgEnum("mastery_outcome", ["pass", "pass-with-gaps", "retry"])
export const planColor = pgEnum("plan_color", [
    "violet", "sun", "coral",
    // Added for the redesign. Appended (not reordered) so the migration is a plain ADD VALUE.
    "berry", "rose", "lime", "mint", "teal", "sky", "ink",
])
export const planLifecycle = pgEnum("plan_lifecycle", ["active", "paused", "completed"])
export const planSchedule = pgEnum("plan_schedule", ["on-track", "behind"])
export const sectionContentStatus = pgEnum("section_content_status", ["pending", "generating", "ready", "failed"])
export const sectionStatus = pgEnum("section_status", ["done", "current", "locked"])
export const sectionStep = pgEnum("section_step", ["learn", "practice", "check"])

// Spread into any table that needs them
const timestamps = {
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}

// _______ Plans _______
export const plans = snakeCase.table("plans",
    {
        id: text().primaryKey().$defaultFn(() => crypto.randomUUID()),
        userId: text().notNull(),   // Clerk generates user id
        name: text().notNull(),
        color: planColor().notNull().default("violet"),
        lifecycle: planLifecycle().notNull().default("active"),
        schedule: planSchedule().notNull().default("on-track"),
        daysBehind: integer().notNull().default(0),
        goal: text().notNull(),
        startDate: date({ mode: "string" }).notNull(),
        endDate: date({ mode: "string" }).notNull(),
        hoursPerWeek: integer().notNull(),
        studyDays: jsonb().$type<Weekday[]>().notNull().default(["mon", "tue", "wed", "thu", "fri"]),
        pausedOn: date({ mode: "string" }),
        completedOn: date({ mode: "string" }),
        rules: jsonb().$type<PlanRules>().notNull(),
        timezone: text().notNull().default("America/New_York"),
        ...timestamps,
    },
    (t) => [index().on(t.userId)],
)

// ______ Plan Drafts ______
export const planDrafts = snakeCase.table("plan_drafts",
    {
        id: uuid().primaryKey().defaultRandom(),
        userId: text().notNull(),
        status: draftStatus().notNull().default("intake"),
        messages: jsonb().$type<UIMessage[]>().notNull().default([]),
        intake: jsonb().$type<Partial<Intake>>().notNull().default({}),
        draft: jsonb().$type<Outline>(),
        planId: text().references(() => plans.id, { onDelete: "set null" }),   // set on commit, milestone 5
        ...timestamps,
    },
    (t) => [index().on(t.userId, t.status)],
)

// ______ Sections ______
export const sections = snakeCase.table("sections",
    {
        id: uuid().primaryKey().defaultRandom(),
        planId: text().notNull().references(() => plans.id, { onDelete: "cascade" }),
        number: integer().notNull(),
        title: text().notNull(),
        summary: text().notNull(),
        week: integer().notNull(),
        minutes: integer().notNull(),
        status: sectionStatus().notNull().default("locked"),
        currentStep: sectionStep(),
        contentStatus: sectionContentStatus().notNull().default("pending"),
        contentError: text(),
        objectives: jsonb().$type<string[]>().notNull().default([]),
        lesson: jsonb().$type<LessonBlock[]>(),
        resources: jsonb().$type<LessonResource[]>().notNull().default([]),
        quiz: jsonb().$type<QuizQuestion[]>().notNull().default([]), // the whole question pool
        quizRound: jsonb().$type<QuizRound>(), // which pool questions the current practice round uses; null = default first round
        checkMessages: jsonb().$type<UIMessage[]>(), // mastery interview in progress; null = none. Moves to mastery_checks when graded
        skippedAt: timestamp({ withTimezone: true }),
        skipReason: text(),
        ...timestamps,
    },
    (t) => [unique().on(t.planId, t.number)],
)

// ______ Quiz Attempts ______
export const quizAttempts = snakeCase.table("quiz_attempts",
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity(),
        userId: text().notNull(),
        sectionId: uuid().notNull().references(() => sections.id, { onDelete: "cascade" }),
        questionId: text().notNull(),
        choiceId: text().notNull(),
        correct: boolean().notNull(),
        createdAt: timestamps.createdAt,
    },
    (t) => [index().on(t.sectionId, t.userId)],
)

// ______ Mastery Checks ______
export const masteryChecks = snakeCase.table("mastery_checks",
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity(),
        userId: text().notNull(),
        sectionId: uuid().notNull().references(() => sections.id, { onDelete: "cascade" }),
        outcome: masteryOutcome().notNull(),
        rubric: jsonb().$type<RubricItem[]>().notNull(),
        transcript: jsonb().$type<{ role: "ai" | "user"; text: string }[]>(),
        takenOn: timestamp({ withTimezone: true }).notNull().defaultNow(),
    }
)

// ______ Redo Items ______
export const redoItems = snakeCase.table("redo_items",
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity(),
        userId: text().notNull(),
        planId: text().notNull().references(() => plans.id, { onDelete: "cascade" }),
        sectionId: uuid().references(() => sections.id, { onDelete: "set null" }),
        concept: text().notNull(),
        prompt: text().notNull(),
        questionId: text(), // quiz question in the section's pool; null = a mastery-check gap
        stage: integer().notNull().default(0), // how far along the spaced schedule (lib/plans/redo.ts) it is
        nextReviewOn: date({ mode: "string" }).notNull(),
        resolvedAt: timestamp({ withTimezone: true }),
        createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    },
    (t) => [
        index().on(t.userId, t.nextReviewOn),
        unique().on(t.sectionId, t.questionId), // one item per missed question; nulls (gaps) don't clash
    ],
)

// ______ Schedule Entries ______
export const scheduleEntries = snakeCase.table("schedule_entries",
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity(),
        userId: text().notNull(),
        planId: text().notNull().references(() => plans.id, { onDelete: "cascade" }),
        sectionId: uuid().references(() => sections.id, { onDelete: "set null" }),
        date: date({ mode: "string" }).notNull(),
        minutes: integer().notNull(),
        done: boolean().notNull().default(false),
        step: sectionStep().notNull(),
    },
    (t) => [index().on(t.userId, t.date)],
)

// ______ Inferred Types ______
export type PlanRow = typeof plans.$inferSelect     // shape a SELECT returns
export type NextPlanRow = typeof plans.$inferInsert // shape an INSERT returns
export type SectionRow = typeof sections.$inferSelect
export type DraftRow = typeof planDrafts.$inferSelect