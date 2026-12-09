import type { CSSProperties } from "react"
import { cn } from "cn"

// A one-shot burst for real wins (passing practice). Pure CSS: every piece starts at the centre
// of the parent and flies to its own offset. Fixed positions (no randomness) so server and client
// render the same thing. Hidden for prefers-reduced-motion (globals.css).
// The parent needs `relative` (and usually `overflow-hidden` isn't wanted: let it spill).

const colors = ["bg-sun", "bg-coral", "bg-mint", "bg-brand", "bg-plan-sky", "bg-plan-rose"]

const pieces = Array.from({ length: 18 }, (_, i) => {
    const angle = (i / 18) * Math.PI * 2
    const distance = 90 + (i % 3) * 45
    return {
        x: Math.round(Math.cos(angle) * distance * 1.6),
        y: Math.round(Math.sin(angle) * distance - 40),
        r: (i % 2 ? 1 : -1) * (180 + i * 25),
        color: colors[i % colors.length],
        delay: (i % 4) * 30,
        round: i % 3 === 0,
    }
})

export default function Confetti({ className }: { className?: string }) {
    return (
        <span aria-hidden="true" className={cn("pointer-events-none absolute inset-0", className)}>
            {pieces.map((p, i) => (
                <span
                    key={i}
                    className={cn(
                        "absolute top-1/2 left-1/2 animate-confetti",
                        p.round ? "size-2.5 rounded-full" : "h-3.5 w-2 rounded-[2px]",
                        p.color
                    )}
                    style={{ "--x": `${p.x}px`, "--y": `${p.y}px`, "--r": `${p.r}deg`, animationDelay: `${p.delay}ms` } as CSSProperties}
                />
            ))}
        </span>
    )
}
