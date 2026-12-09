import { cn } from "cn"
import { eyebrow, pageTitle } from "@/components/plans/bits"

// Sits at the top of the chat column, so it lines up with the chat whether the outline panel is open or not
export function NewPlanHeading() {
    return (
        <header className="flex flex-col gap-3">
            <span className={cn(eyebrow, "text-brand-ink")}>New learning plan</span>
            <h1 className={pageTitle}>
                What do you want to <span className="highlight">learn</span>?
            </h1>
        </header>
    )
}
