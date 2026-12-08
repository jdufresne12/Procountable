import { notFound } from "next/navigation"
import { Breadcrumbs, card } from "@/components/plans/bits"
import PlanSettingsForm from "@/components/plans/PlanSettingsForm"
import DeletePlanButton from "@/components/plans/DeletePlanButton"
import { getPlanSummary } from "@/lib/server/plans"

export default async function EditPlanPage(props: PageProps<"/your-plans/[planId]/edit">) {
    const { planId } = await props.params
    const plan = await getPlanSummary(planId)
    if (!plan) notFound()

    return (
        <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:py-10">
            <header className="flex flex-col gap-4">
                <Breadcrumbs
                    items={[
                        { label: "Your plans", href: "/your-plans" },
                        { label: plan.name, href: `/your-plans/${plan.id}` },
                        { label: "Edit" },
                    ]}
                />
                <div className="flex flex-col gap-1.5">
                    <h1 className="font-heading text-3xl font-bold tracking-tight">Edit plan</h1>
                    <p className="text-[15px] text-slate-600">
                        Study days and hours per week can&apos;t be changed yet, because that means rebuilding the schedule.
                    </p>
                </div>
            </header>

            <section className={`${card} p-4 sm:p-8`}>
                <PlanSettingsForm planId={plan.id} name={plan.name} color={plan.color} rules={plan.rules} />
            </section>

            <section aria-labelledby="delete-heading" className={`${card} flex flex-col gap-3 p-4 sm:p-8`}>
                <div className="flex flex-col gap-1">
                    <h2 id="delete-heading" className="font-heading text-lg font-bold">
                        Delete plan
                    </h2>
                    <p className="text-[15px] text-slate-600">
                        Removes this plan with all its sections, progress and quiz history. This can&apos;t be undone. To take a
                        break instead, pause the plan from its page.
                    </p>
                </div>
                <DeletePlanButton planId={plan.id} name={plan.name} />
            </section>
        </main>
    )
}
