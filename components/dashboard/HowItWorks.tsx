import { cn } from "cn"
import { cardBase } from "@/components/ui/card"
import { eyebrow } from "@/components/plans/bits"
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

const stepTones = ["bg-sun text-on-bright", "bg-coral-soft text-coral-ink", "bg-mint text-on-bright"]

// Shown on the empty dashboard: what happens after "Create a plan"
const HowItWorks = () => (
    <section aria-labelledby="how-heading" className="flex flex-col gap-3">
        <h2 id="how-heading" className={eyebrow}>
            How it works
        </h2>
        <ol className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {steps.map((s, i) => (
                <li key={s.title} className={cn(cardBase, "flex flex-col gap-4 p-5")}>
                    <div className="flex items-center justify-between gap-3">
                        <span className="font-heading text-5xl leading-none font-bold tracking-tighter text-brand-ink tabular-nums">
                            {i + 1}
                        </span>
                        <span className={cn("flex size-11 items-center justify-center rounded-2xl border-2 border-edge", stepTones[i])}>
                            <s.icon className="size-5" aria-hidden="true" />
                        </span>
                    </div>
                    <div className="flex flex-col gap-1">
                        <h3 className="font-heading text-lg font-bold">{s.title}</h3>
                        <p className="text-sm text-muted-foreground">{s.body}</p>
                    </div>
                </li>
            ))}
        </ol>
    </section>
)

export default HowItWorks
