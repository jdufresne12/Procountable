import { getRedoQueue } from "@/lib/server/redo"
import RedoReview from "@/components/redo/RedoReview"

export const metadata = { title: "Redo queue" }

export default async function RedoPage() {
    const { due, later } = await getRedoQueue()

    return (
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:py-10">
            <header className="flex flex-col gap-1.5">
                <h1 className="font-heading text-3xl font-bold tracking-tight sm:text-4xl">Redo queue</h1>
                <p className="text-[15px] text-slate-500">
                    {due.length} due today{later > 0 && ` · ${later} coming up later`}. Missed quiz questions and mastery gaps come back
                    on a spaced schedule until they stick.
                </p>
            </header>

            {due.length === 0 ? (
                <section className="rounded-3xl border border-dashed border-slate-300 p-6">
                    <p className="text-[15px] text-slate-600">
                        Nothing due right now.{" "}
                        {later > 0 ? "Check back tomorrow." : "Missed quiz questions and mastery-check gaps show up here."}
                    </p>
                </section>
            ) : (
                <RedoReview items={due} />
            )}
        </main>
    )
}
