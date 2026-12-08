import { GraduationCap, ListChecks, MessageSquare, type LucideIcon } from "lucide-react"

const steps: { icon: LucideIcon; title: string; body: string }[] = [
    {
        icon: MessageSquare,
        title: "Describe it",
        body: "A short chat about your goal, how much time you have, and where you're starting from.",
    },
    {
        icon: ListChecks,
        title: "Review the plan",
        body: "The AI drafts sections on a weekly schedule. Edit anything before you commit.",
    },
    {
        icon: GraduationCap,
        title: "Learn, practice, check",
        body: "Each section has a lesson with vetted resources, then a graded quiz before you move on.",
    },
]

// Shown on the empty dashboard: what happens after "Create a plan"
const HowItWorks = () => (
    <section aria-labelledby="how-heading" className="flex flex-col gap-3">
        <h2 id="how-heading" className="text-[13px] font-bold tracking-[0.08em] text-slate-500 uppercase">
            How it works
        </h2>
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {steps.map((s, i) => (
                <li key={s.title} className="flex flex-col gap-3 rounded-3xl border border-slate-200 bg-white p-5">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
                            <s.icon className="size-5" aria-hidden="true" />
                        </span>
                        <span className="text-[13px] font-bold text-slate-400">Step {i + 1}</span>
                    </div>
                    <div className="flex flex-col gap-1">
                        <h3 className="font-heading text-lg font-bold">{s.title}</h3>
                        <p className="text-sm text-slate-600">{s.body}</p>
                    </div>
                </li>
            ))}
        </ol>
    </section>
)

export default HowItWorks
