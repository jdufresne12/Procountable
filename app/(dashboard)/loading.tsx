import { cn } from "cn"
import { card, skeleton } from "@/components/plans/bits"

// Shaped like the dashboard (greeting, Up next + Today, the week), so nothing jumps when it arrives.
// Hidden from screen readers except one "Loading" status.
export default function Loading() {
    return (
        <main className="page flex flex-col gap-8 py-6 sm:py-8 lg:gap-10 lg:py-10" aria-busy="true">
            <p role="status" className="sr-only">
                Loading your dashboard
            </p>
            <div className="flex flex-col gap-3" aria-hidden="true">
                <span className={cn(skeleton, "h-3 w-40")} />
                <span className={cn(skeleton, "h-12 w-72 max-w-full rounded-2xl sm:h-14 sm:w-md")} />
                <span className={cn(skeleton, "h-9 w-44")} />
            </div>
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" aria-hidden="true">
                <div className={cn(card, "flex h-80 flex-col gap-5 border-border p-6 sm:p-7")}>
                    <span className={cn(skeleton, "h-7 w-48")} />
                    <span className={cn(skeleton, "h-9 w-3/4 rounded-xl")} />
                    <span className={cn(skeleton, "h-12 w-full rounded-2xl")} />
                    <span className={cn(skeleton, "mt-auto h-14 w-32 rounded-2xl")} />
                </div>
                <div className={cn(card, "flex flex-col gap-3 border-border p-6")}>
                    <span className={cn(skeleton, "h-6 w-24")} />
                    <span className={cn(skeleton, "h-16 w-full rounded-2xl")} />
                    <span className={cn(skeleton, "h-16 w-full rounded-2xl")} />
                </div>
            </div>
            <div className={cn(card, "h-72 border-border p-6")} aria-hidden="true">
                <span className={cn(skeleton, "h-7 w-36")} />
            </div>
        </main>
    )
}
