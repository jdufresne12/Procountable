import { notFound } from "next/navigation"
import { ArrowRight, Flame, Plus, Trash2 } from "lucide-react"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input, inputClass } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { TabLink, TabList } from "@/components/ui/tabs"
import { Progress } from "@/components/ui/progress"
import { SectionMark, eyebrow } from "@/components/plans/bits"
import { PLAN_COLOR_STYLES, type PlanColorName } from "@/lib/plan-colors"
import MotionDemo from "./MotionDemo"

// TEMPORARY: design review page for the redesign. Delete app/dev/ once the redesign ships.

const tabs = ["active", "paused", "completed"] as const

const semantic = [
    ["background", "bg-background"], ["card", "bg-card"], ["muted", "bg-muted"], ["foreground", "bg-foreground"],
    ["muted-foreground", "bg-muted-foreground"], ["border", "bg-border"], ["primary", "bg-primary"],
    ["brand-soft", "bg-brand-soft"], ["sun", "bg-sun"], ["coral", "bg-coral"], ["coral-soft", "bg-coral-soft"],
    ["mint", "bg-mint"], ["mint-soft", "bg-mint-soft"], ["destructive", "bg-destructive"],
] as const

function Section({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="flex flex-col gap-5 border-t border-border pt-10">
            <h2 className="font-heading text-2xl font-bold tracking-tight">{title}</h2>
            {children}
        </section>
    )
}

export default async function StyleguidePage(props: PageProps<"/dev/styleguide">) {
    if (process.env.NODE_ENV === "production") notFound()
    const { tab: tabParam } = await props.searchParams
    const tab = tabs.find((t) => t === tabParam) ?? "active"
    const planColors = Object.entries(PLAN_COLOR_STYLES) as [PlanColorName, (typeof PLAN_COLOR_STYLES)[PlanColorName]][]

    return (
        <main className="page flex flex-col gap-10 py-10 lg:py-14">
            <header className="flex flex-col gap-3">
                <p className={eyebrow}>Dev · temporary</p>
                <h1 className="font-heading text-display-sm font-bold sm:text-display">Procountable styleguide</h1>
                <p className="max-w-2xl text-lg text-muted-foreground">
                    Direction B (sharp and editorial) with A&apos;s celebration moments. Everything here reads from the
                    tokens in <code className="rounded bg-foreground/[0.06] px-1.5 py-0.5 text-[0.9em]">app/globals.css</code>.
                </p>
            </header>

            <Section title="Type">
                <div className="flex flex-col gap-4">
                    <p className={eyebrow}>Section 2 of 4 · about 1h</p>
                    <p className="font-heading text-display font-bold">Objects &amp; unions</p>
                    <p className="font-heading text-display-sm font-bold">Good morning, John</p>
                    <p className="font-heading text-3xl font-bold tracking-tight">Heading 1 · Space Grotesk 700</p>
                    <p className="font-heading text-xl font-bold tracking-tight">Heading 2 · card titles</p>
                    <p className="max-w-[68ch] text-[17px] leading-relaxed">
                        Lesson body is Inter at 17px with relaxed leading, capped near 68 characters a line so long
                        reads stay comfortable. A type describes what kind of value something is.
                    </p>
                    <p className="text-sm text-muted-foreground">Supporting text · muted-foreground (6.2:1 on the page)</p>
                    <p className="text-sm text-subtle-foreground">Meta text · subtle-foreground (4.6:1, AA)</p>
                    <pre className="overflow-x-auto rounded-2xl bg-code p-5 text-sm leading-relaxed text-code-foreground">
                        {`type Shape = Circle | Square\nfunction area(shape: Shape): number { … }`}
                    </pre>
                </div>
            </Section>

            <Section title="Colour">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                    {semantic.map(([name, cls]) => (
                        <div key={name} className="flex flex-col gap-2">
                            <span className={`h-14 rounded-2xl border border-border ${cls}`} />
                            <span className="font-mono text-xs text-muted-foreground">{name}</span>
                        </div>
                    ))}
                </div>
            </Section>

            <Section title="Plan colours (10)">
                <p className="max-w-2xl text-muted-foreground">
                    Each plan keeps its colour on cards, the calendar, session rows and the stepper. Only violet, sun and
                    coral exist in the database today; the rest arrive with the schema change.
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
                    {planColors.map(([name, c], i) => (
                        <div key={name} className={`flex flex-col gap-4 rounded-3xl p-5 ${c.soft}`}>
                            <div className="flex items-center justify-between">
                                <span className={`size-4 rounded-full ${c.solid}`} />
                                <span className={`font-mono text-xs font-medium uppercase ${c.ink}`}>{c.label}</span>
                            </div>
                            <p className={`font-heading text-lg leading-tight font-bold ${c.ink}`}>Plan title here</p>
                            <div className="flex items-center gap-2">
                                <Progress value={20 + i * 8} label={`${c.label} sample`} fillClassName={c.solid} trackClassName="bg-card/70" className="flex-1" />
                                <span className={`text-xs font-semibold tabular-nums ${c.ink}`}>{20 + i * 8}%</span>
                            </div>
                            <span className={`inline-flex h-9 items-center justify-center rounded-xl text-sm font-semibold ${c.solid} ${c.fg}`}>
                                Continue
                            </span>
                        </div>
                    ))}
                </div>
            </Section>

            <Section title="Buttons">
                <div className="flex flex-wrap items-center gap-3">
                    <Button>Continue <ArrowRight /></Button>
                    <Button variant="secondary">Pause plan</Button>
                    <Button variant="soft"><Plus /> New plan</Button>
                    <Button variant="ink">Retry practice</Button>
                    <Button variant="ghost">Cancel</Button>
                    <Button variant="destructive"><Trash2 /> Delete plan</Button>
                    <Button variant="link">See all plans</Button>
                    <Button disabled>Disabled</Button>
                </div>
                <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-primary p-6">
                    <Button variant="sun" size="lg">Continue <ArrowRight /></Button>
                    <span className="text-sm text-primary-foreground/80">sun on violet: the Up next call to action</span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <Button size="sm">Small</Button>
                    <Button>Default (44px)</Button>
                    <Button size="lg">Large</Button>
                    <Button size="icon" variant="secondary" aria-label="Add"><Plus /></Button>
                    <Button size="icon-sm" variant="ghost" aria-label="Add"><Plus /></Button>
                </div>
            </Section>

            <Section title="Inputs">
                <div className="grid max-w-2xl gap-5 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="sg-name">Plan name</Label>
                        <Input id="sg-name" placeholder="TypeScript for React" />
                    </div>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="sg-bad">With an error</Label>
                        <Input id="sg-bad" aria-invalid defaultValue="?" />
                        <p className="text-sm text-destructive">Give your plan a name.</p>
                    </div>
                    <div className="flex flex-col gap-2">
                        <Label htmlFor="sg-dis">Disabled</Label>
                        <Input id="sg-dis" disabled defaultValue="2 hours / week" />
                    </div>
                    <div className="flex flex-col gap-2 sm:col-span-2">
                        <Label htmlFor="sg-ta">Textarea</Label>
                        <textarea id="sg-ta" rows={3} className={`${inputClass} py-3`} placeholder="Ask about this section…" />
                    </div>
                </div>
            </Section>

            <Section title="Badges">
                <div className="flex flex-wrap gap-2">
                    <Badge tone="mint">On track</Badge>
                    <Badge tone="coral">2 days behind</Badge>
                    <Badge tone="sun">Passed with gaps</Badge>
                    <Badge tone="brand">In progress</Badge>
                    <Badge>Paused</Badge>
                    <Badge tone="outline">Draft</Badge>
                    <Badge tone="solid"><Flame aria-hidden="true" /> 12-day streak</Badge>
                </div>
                <div className="flex items-center gap-4">
                    <SectionMark status="done" size="lg" />
                    <SectionMark status="current" size="lg" />
                    <SectionMark status="locked" size="lg" />
                    <span className="text-sm text-muted-foreground">Section marks: done (mint), current, locked</span>
                </div>
            </Section>

            <Section title="Tabs">
                <TabList aria-label="Plan status" className="self-start">
                    {tabs.map((t) => (
                        <TabLink key={t} href={`/dev/styleguide?tab=${t}`} active={t === tab} count={t === "active" ? 2 : 0} scroll={false}>
                            {t[0].toUpperCase() + t.slice(1)}
                        </TabLink>
                    ))}
                </TabList>
            </Section>

            <Section title="Progress">
                <div className="flex max-w-xl flex-col gap-4">
                    {[0, 25, 60, 100].map((v) => (
                        <div key={v} className="flex items-center gap-3">
                            <Progress value={v} label={`Sample ${v}%`} className="flex-1" />
                            <span className="w-10 text-right text-sm font-semibold tabular-nums">{v}%</span>
                        </div>
                    ))}
                </div>
            </Section>

            <Section title="Cards">
                <div className="grid gap-5 md:grid-cols-3">
                    <Card>
                        <CardHeader>
                            <CardTitle>Static card</CardTitle>
                            <CardDescription>24px radius, hairline border, soft tinted shadow.</CardDescription>
                        </CardHeader>
                    </Card>
                    <Card interactive tabIndex={0}>
                        <CardHeader>
                            <CardTitle>Interactive card</CardTitle>
                            <CardDescription>Lifts 2px with a violet glow on hover. For cards that are links.</CardDescription>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle>With footer</CardTitle>
                            <CardDescription>Footer actions sit on a divider.</CardDescription>
                        </CardHeader>
                        <CardFooter>
                            <a href="#" className={buttonVariants({ size: "sm" })}>Open</a>
                            <Button size="sm" variant="ghost">Later</Button>
                        </CardFooter>
                    </Card>
                </div>
            </Section>

            <Section title="Motion">
                <p className="max-w-2xl text-muted-foreground">
                    Fast (150–360ms), transform and opacity only, and all of it rests under reduced motion. Press any
                    button above to feel the press scale.
                </p>
                <MotionDemo />
            </Section>
        </main>
    )
}
