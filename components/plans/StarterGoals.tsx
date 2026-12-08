import { ArrowUpRight } from "lucide-react"
import { startDraft } from "@/app/your-plans/new/actions"
import { STARTER_GOALS } from "@/lib/plans/starters"
import { focusRing } from "./bits"

// Example goals: each chip starts a draft and sends its goal as the first chat message
const StarterGoals = ({ heading = "Or try an example" }: { heading?: string }) => (
    <section aria-label={heading} className="flex flex-col gap-2.5">
        <h3 className="text-[13px] font-bold tracking-[0.08em] text-slate-500 uppercase">{heading}</h3>
        <form action={startDraft} className="flex flex-wrap gap-2">
            {STARTER_GOALS.map((g) => (
                <button
                    key={g.id}
                    type="submit"
                    name="starter"
                    value={g.id}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full border-2 border-brand-soft bg-white px-4 py-1.5 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-soft ${focusRing}`}
                >
                    {g.label}
                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
            ))}
        </form>
    </section>
)

export default StarterGoals
