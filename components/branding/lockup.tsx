import { CanaryWordmarkText } from "@/components/branding/canary-wordmark-text";
import { Canary } from "@/components/ui/icons";

/* The brand lockup (canary-lockup.svg, same as the webapp and mobile-ios
   docs/images/lockup.svg): mark + wordmark in its own proportions. The mark's
   top sits on the x-height line and its foot on the descender; the mark is
   695/527 of the x-height tall and the gap is 193/527 of it. Decorative: the
   link around it carries the accessible name. */
export function Lockup({ textHeight = 16, fill = "fill-primary" }: { textHeight?: number; fill?: string }) {
  return (
    <span aria-hidden className="inline-flex shrink-0 items-start" style={{ gap: textHeight * (193 / 527) }}>
      <Canary style={{ height: textHeight * (695 / 527) }} className={`w-auto shrink-0 ${fill}`} />
      <CanaryWordmarkText style={{ height: textHeight }} className={`w-auto shrink-0 ${fill}`} />
    </span>
  )
}
