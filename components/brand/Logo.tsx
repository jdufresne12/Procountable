import { cn } from "cn"

// The full logo as two stacked layers with the same viewBox:
//   /logo-full-mark.svg  the colourful mark (unchanged artwork)
//   /logo-wordmark.svg   the wordmark, used as a CSS mask so it takes the current text colour
// So the wordmark follows the theme (dark ink, white on violet, light in dark mode).
export default function Logo({ className }: { className?: string }) {
    return (
        <span role="img" aria-label="Procountable" className={cn("relative inline-block aspect-[288.57/64] h-8", className)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- tiny static SVG layered under a mask */}
            <img src="/logo-full-mark.svg" alt="" className="absolute inset-0 size-full" />
            <span
                aria-hidden="true"
                className="absolute inset-0 bg-current mask-[url(/logo-wordmark.svg)] mask-contain mask-no-repeat"
            />
        </span>
    )
}
