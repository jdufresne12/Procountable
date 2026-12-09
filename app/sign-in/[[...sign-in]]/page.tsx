import { SignIn } from "@clerk/nextjs"
import { Check, Flame, Lock } from "lucide-react"
import Logo from "@/components/brand/Logo"

// Visual only: Clerk handles the whole flow. `elements` adds our classes to Clerk's parts, so the
// card gets the Punchy look (ink outline, hard shadow, chunky inputs). Colours and fonts already come
// from the CSS variables in the root layout's ClerkProvider appearance, so dark mode follows the theme.
// "!" wins over Clerk's own styles where they'd otherwise take precedence.
const signInAppearance = {
    elements: {
        rootBox: "w-full! max-w-[400px]!",
        cardBox: "w-full! max-w-none! rounded-3xl! border-2! border-edge! shadow-hard-lg!",
        card: "shadow-none! rounded-none! px-6! sm:px-8!",
        headerTitle: "font-heading! text-2xl! font-bold! tracking-tight!",
        headerSubtitle: "text-muted-foreground!",
        socialButtonsBlockButton:
            "h-11! rounded-xl! border-2! border-edge! shadow-hard-sm! transition-[translate,scale,box-shadow]! duration-150! hover:-translate-y-px! active:translate-x-[3px]! active:translate-y-[3px]! active:shadow-none!",
        socialButtonsBlockButtonText: "font-semibold! text-foreground!",
        formFieldLabel: "font-semibold!",
        formFieldInput:
            "h-11! rounded-xl! border-2! border-input! bg-card! shadow-none! focus:border-edge! focus:shadow-hard-sm!",
        formButtonPrimary:
            "h-11! rounded-xl! border-2! border-edge! bg-primary! text-sm! font-semibold! text-primary-foreground! shadow-hard-sm! transition-[translate,scale,box-shadow,background-color]! duration-150! hover:bg-primary-hover! hover:-translate-y-px! active:translate-x-[3px]! active:translate-y-[3px]! active:shadow-none!",
        footerActionLink: "font-semibold! text-brand-ink! underline! decoration-2! underline-offset-4!",
        dividerLine: "bg-border!",
    },
}

export default function Page() {
    return (
        <main className="grid min-h-dvh w-full grid-cols-1 lg:grid-cols-2">
            {/* Brand side (desktop): what Procountable is, with a peek at the app */}
            <section className="relative hidden overflow-hidden border-r-2 border-edge bg-primary text-primary-foreground lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
                {/* self-start: in a column the logo would otherwise stretch to full width and its two layers misalign */}
                <Logo className="h-9 self-start text-primary-foreground" />

                <div className="flex max-w-xl flex-col gap-6">
                    <h1 className="font-heading text-display leading-[1.02] font-bold tracking-tight">
                        Learn anything, one <span className="text-sun">week</span> at a time.
                    </h1>
                    <p className="max-w-md text-lg font-medium">
                        Tell the AI what you want to learn. Get a weekly plan with lessons, practice and checks that keep you honest.
                    </p>
                </div>

                {/* Decorative stickers: a mini "Up next" card, a streak and a passed check */}
                <div aria-hidden="true" className="relative h-56">
                    <div className="absolute top-2 left-0 w-80 -rotate-3 rounded-3xl border-2 border-edge bg-card p-5 text-foreground shadow-hard-lg">
                        <span className="inline-flex h-6 items-center rounded-full border-2 border-edge bg-sun px-2.5 text-[11px] font-bold text-on-bright">
                            Up next · 25m today
                        </span>
                        <p className="mt-3 font-heading text-xl leading-tight font-bold">Objects, interfaces and union types</p>
                        <div className="mt-4 flex gap-2 text-xs font-semibold">
                            <span className="inline-flex h-8 items-center gap-1 rounded-xl border-2 border-edge bg-mint px-2.5 text-on-bright">
                                <Check className="size-3.5" strokeWidth={3} /> Learn
                            </span>
                            <span className="inline-flex h-8 items-center rounded-xl border-2 border-edge bg-primary px-2.5 text-primary-foreground">Practice</span>
                            <span className="inline-flex h-8 items-center gap-1 rounded-xl border-2 border-dashed border-border-strong px-2.5 text-muted-foreground">
                                <Lock className="size-3.5" /> Check
                            </span>
                        </div>
                    </div>
                    <span className="absolute top-0 left-72 inline-flex h-10 rotate-6 items-center gap-1.5 rounded-full border-2 border-edge bg-sun px-4 text-sm font-bold text-on-bright shadow-hard-sm">
                        <Flame className="size-4.5 fill-coral text-coral" /> 12-day streak
                    </span>
                    <span className="absolute bottom-6 left-80 inline-flex h-10 -rotate-2 items-center gap-1.5 rounded-full border-2 border-edge bg-mint px-4 text-sm font-bold text-on-bright shadow-hard-sm">
                        <Check className="size-4" strokeWidth={3} /> Mastery check passed
                    </span>
                </div>
            </section>

            {/* Sign-in side */}
            <section className="flex flex-col items-center justify-start gap-8 px-4 py-10 sm:justify-center sm:py-12">
                {/* Phones and tablets: logo and a short headline above the card */}
                <div className="flex w-full max-w-[400px] flex-col gap-4 lg:hidden">
                    <Logo className="self-start" />
                    <p className="font-heading text-[2rem] leading-[1.05] font-bold tracking-tight">
                        Learn anything, one <span className="highlight">week</span> at a time.
                    </p>
                </div>
                <SignIn appearance={signInAppearance} />
            </section>
        </main>
    )
}
