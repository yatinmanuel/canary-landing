"use client"

import { createContext, useContext, useState, type ReactNode } from "react"
import { CheckIcon, LoaderIcon } from "lucide-react"

import { track } from "@/components/analytics/posthog"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

/* The waitlist lives in one dialog for the whole page; any WaitlistButton
   opens it, and records where it was opened from. */

const Ctx = createContext<(from: string) => void>(() => {})
const SIZES = [
  { value: "1-5", label: "1–5" },
  { value: "6-20", label: "6–20" },
  { value: "21-100", label: "21–100" },
  { value: "100+", label: "100+" },
]
const field =
  "h-12 w-full rounded-xl border border-input bg-background px-4 text-[15px] text-foreground outline-none transition-colors placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"

export function WaitlistProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState("")
  const [state, setState] = useState<"idle" | "sending" | "done">("idle")
  const [error, setError] = useState<string | null>(null)
  const [size, setSize] = useState("")
  const [notes, setNotes] = useState<"no" | "sent" | "failed">("no") // what happened to the newsletter opt-in

  const show = (where: string) => {
    setFrom(where); setError(null); setOpen(true)
    track("waitlist_opened", { from: where })
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    setState("sending"); setError(null)
    try {
      const r = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: f.get("email"), organization: f.get("organization"), fleetSize: size, newsletter: f.get("newsletter") === "on", website: f.get("website") }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok) { setError(j.error ?? "Couldn't add you right now. Try again in a minute."); setState("idle"); return }
      track("waitlist_submitted", { from, fleet_size: size || "not_given", newsletter: j.newsletter ?? "no" })
      setNotes(j.newsletter ?? "no"); setState("done")
    } catch {
      setError("You seem to be offline. Try again."); setState("idle")
    }
  }

  return (
    <Ctx.Provider value={show}>
      {children}
      <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o && state === "done") { setState("idle"); setSize("") } }}>
        <DialogContent>
          {state === "done" ? (
            <div className="py-2">
              <span className="grid size-11 place-items-center rounded-full bg-primary/12 text-primary"><CheckIcon className="size-5" /></span>
              <DialogTitle className="mt-5">You&apos;re on the list</DialogTitle>
              <DialogDescription>
                We&apos;ll be in touch as Canary opens up.
                {notes === "sent" && " To get Canary Notes too, click the link we just emailed you."}
                {notes === "failed" && " We couldn't send the Canary Notes confirmation just now; tick the box again another day."}
              </DialogDescription>
            </div>
          ) : (
            <>
              <DialogTitle>Join the waitlist</DialogTitle>
              <DialogDescription>We&apos;re bringing on a small number of fleets first. Tell us about yours.</DialogDescription>
              <form onSubmit={submit} className="mt-7 flex flex-col gap-4" noValidate={false}>
                <label className="flex flex-col gap-2 text-[14px] font-medium text-foreground">Work email
                  <input name="email" type="email" required autoComplete="email" placeholder="you@company.com" className={field} />
                </label>
                <label className="flex flex-col gap-2 text-[14px] font-medium text-foreground">Organization
                  <input name="organization" required minLength={2} maxLength={120} autoComplete="organization" placeholder="Company or fleet name" className={field} />
                </label>
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-[14px] font-medium text-foreground">Cars in your fleet <span className="font-normal text-muted-foreground">(optional)</span></legend>
                  <div className="grid grid-cols-4 gap-2" role="radiogroup">
                    {SIZES.map((s) => (
                      <button key={s.value} type="button" role="radio" aria-checked={size === s.value} onClick={() => setSize(size === s.value ? "" : s.value)}
                        className={cn("h-11 rounded-xl border text-[14px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          size === s.value ? "border-primary bg-primary/10 text-foreground" : "border-input text-muted-foreground hover:border-foreground/30 hover:text-foreground")}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="flex cursor-pointer items-start gap-3 text-[14px] text-muted-foreground">
                  <input name="newsletter" type="checkbox" className="mt-[3px] size-4 shrink-0 cursor-pointer rounded border-input accent-[hsl(var(--primary))]" />
                  <span>Also send me Canary Notes, our occasional newsletter. We&apos;ll email you to confirm.</span>
                </label>
                {/* Honeypot, hidden from people and screen readers. */}
                <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                <p aria-live="polite" className="min-h-0 text-[14px] text-primary-ink empty:hidden">{error ?? ""}</p>
                <button type="submit" disabled={state === "sending"}
                  className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card">
                  {state === "sending" && <LoaderIcon className="size-4 animate-spin" />}
                  {state === "sending" ? "Joining…" : "Join the waitlist"}
                </button>
                <p className="text-center text-[12.5px] text-muted-foreground">We&apos;ll only email you about Canary. Unsubscribe anytime.</p>
              </form>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Ctx.Provider>
  )
}

export function WaitlistButton({ from, children = "Join the waitlist", className = "" }: { from: string; children?: ReactNode; className?: string }) {
  const open = useContext(Ctx)
  return (
    <button type="button" onClick={() => open(from)}
      className={cn("inline-flex h-[46px] shrink-0 items-center justify-center rounded-[10px] bg-primary px-6 text-[13.5px] font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background", className)}>
      {children}
    </button>
  )
}
