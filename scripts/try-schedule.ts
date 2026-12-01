import { buildSchedule } from "../lib/plans/schedule"

console.table(
    buildSchedule({
        sections: [
            { number: 1, week: 1, minutes: 120 },
            { number: 2, week: 1, minutes: 180 },
            { number: 3, week: 2, minutes: 240 },
        ],
        startDate: "2026-11-30",
        weeks: 2,
        studyDays: ["mon", "wed", "fri"],
        hoursPerWeek: 5,
    }),
)