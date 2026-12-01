import { z } from "zod"

export const planRulesSchema = z.object({
    masteryCheck: z.boolean(),
    reminderTime: z.string().regex(/^\d{2}:\d{2}$/).nullable(), // "19:30", or null for no reminders
    allowSkipping: z.boolean(),
})

export type PlanRules = z.infer<typeof planRulesSchema>

export const defaultPlanRules: PlanRules = { masteryCheck: true, reminderTime: "19:30", allowSkipping: false }