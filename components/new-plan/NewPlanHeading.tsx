// Sits at the top of the chat column, so it lines up with the chat whether the outline panel is open or not
export function NewPlanHeading() {
    return (
        <header className="flex flex-col gap-1.5">
            <span className="text-[13px] font-bold tracking-[0.08em] text-brand-ink uppercase">New learning plan</span>
            <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">What do you want to learn?</h1>
        </header>
    )
}
