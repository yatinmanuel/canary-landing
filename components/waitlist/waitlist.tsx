"use client"

import Link from "next/link"
import { createContext, useContext, useState, useSyncExternalStore, type ReactNode, type UIEvent } from "react"
import { CheckIcon, LoaderIcon } from "lucide-react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { SheetContent } from "@/components/ui/sheet"
import { track } from "@/components/analytics/posthog"
import { cn } from "@/lib/utils"
import { INTERESTS, USES, VEHICLES } from "@/lib/waitlist-options"

/* The waitlist lives in one dialog for the whole page; any WaitlistButton
   opens it. (`from` names the button, sent to analytics.)
   A centred dialog on wider screens, a bottom sheet on phones. Clicking outside
   never closes it, and once something is typed, X or Esc asks before throwing
   it away, so a stray tap can't lose a half-filled form.
   Joining needs a ticked Terms and Privacy box. Once they're on the list, an
   optional second step asks a few questions about the fleet; every one can be
   skipped, and the answers are saved with a signed token from the signup. */

// Phones get the sheet. Read on the client only; the server renders the dialog.
const PHONE = "(max-width: 639px)"
const usePhone = () => useSyncExternalStore(
  (cb) => { const m = window.matchMedia(PHONE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb) },
  () => window.matchMedia(PHONE).matches,
  () => false,
)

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
  const [state, setState] = useState<"idle" | "sending" | "details" | "saving" | "done">("idle")
  const [token, setToken] = useState<{ e: string; t: string; s: string } | null>(null) // lets step 2 save answers
  const [from, setFrom] = useState("")
  const [answers, setAnswers] = useState<Record<"vehicles" | "uses" | "interests", string[]>>({ vehicles: [], uses: [], interests: [] })
  const [error, setError] = useState<string | null>(null)
  const [size, setSize] = useState("")
  const [notes, setNotes] = useState<"no" | "sent" | "failed">("no") // what happened to the newsletter opt-in
  const [rejoin, setRejoin] = useState<"" | "sent" | "failed">("") // set when they had unsubscribed before
  const [dirty, setDirty] = useState(false) // anything typed or picked yet
  const [leaving, setLeaving] = useState(false) // showing "Leave without joining?"
  const [edges, setEdges] = useState({ top: false, bottom: true }) // which edges of step 2's questions to fade
  const phone = usePhone()
  const Content = phone ? SheetContent : DialogContent

  const close = () => {
    setOpen(false); setLeaving(false); setDirty(false)
    if (state === "done" || state === "details" || state === "saving") {
      setState("idle"); setSize(""); setRejoin(""); setToken(null); setAnswers({ vehicles: [], uses: [], interests: [] }); setEdges({ top: false, bottom: true })
    }
  }
  // X and Esc land here; with a half-filled form, ask first.
  const onOpenChange = (o: boolean) => {
    if (o) return setOpen(true)
    if (dirty && (state === "idle" || state === "sending")) return setLeaving(true)
    close()
  }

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
        body: JSON.stringify({ email: f.get("email"), organization: f.get("organization"), fleetSize: size, newsletter: f.get("newsletter") === "on", agree: f.get("agree") === "on", website: f.get("website") }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok) { setError(j.error ?? "Couldn't add you right now. Try again in a minute."); setState("idle"); return }
      track("waitlist_submitted", { from, fleet_size: size || "not_given", newsletter: j.newsletter ?? "no", rejoin: j.rejoin || "no" })
      setNotes(j.newsletter ?? "no"); setRejoin(j.rejoin ?? ""); setToken(j.details ?? null)
      setState(j.details ? "details" : "done")
    } catch {
      setError("You seem to be offline. Try again."); setState("idle")
    }
  }

  // Fade an edge of the questions only while there's more to scroll that way.
  const onScroll = (e: UIEvent<HTMLDivElement>) => {
    const el = e.currentTarget
    const top = el.scrollTop > 2, bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2
    if (top !== edges.top || bottom !== edges.bottom) setEdges({ top, bottom })
  }

  const toggle = (k: keyof typeof answers, v: string) =>
    setAnswers((a) => ({ ...a, [k]: a[k].includes(v) ? a[k].filter((x) => x !== v) : [...a[k], v] }))

  async function saveDetails(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const note = String(new FormData(e.currentTarget).get("note") ?? "").trim()
    if (!token || (!note && !answers.vehicles.length && !answers.uses.length && !answers.interests.length)) return setState("done")
    setState("saving"); setError(null)
    try {
      const r = await fetch("/api/waitlist/details", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...token, ...answers, note }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok) { setError(j.error ?? "Couldn't save your answers. Try again, or skip."); setState("details"); return }
      track("waitlist_details_saved", { vehicles: answers.vehicles.length, uses: answers.uses.length, interests: answers.interests.length, note: note.length > 0 })
      setState("done")
    } catch {
      setError("You seem to be offline. Try again, or skip."); setState("details")
    }
  }

  // A question as a grid of tick-box tiles; any number can be picked.
  const chips = (k: keyof typeof answers, legend: string, options: string[]) => (
    <fieldset className="flex flex-col">
      <legend className="mb-3 text-[14.5px] font-medium text-foreground">{legend}</legend>
      <div className="grid grid-cols-2 gap-2">
        {options.map((o) => {
          const on = answers[k].includes(o)
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => toggle(k, o)}
              className={cn("flex min-h-11 items-center gap-2.5 rounded-[10px] border px-3 py-2 text-left text-[13.5px] leading-[1.3] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                on ? "border-primary/70 bg-primary/[0.07] text-foreground" : "border-input text-muted-foreground hover:border-foreground/25 hover:text-foreground")}>
              <span aria-hidden className={cn("grid size-4 shrink-0 place-items-center rounded-[4px] border transition-colors",
                on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/50")}>
                {on && <CheckIcon className="size-3" strokeWidth={3} />}
              </span>
              {o}
            </button>
          )
        })}
      </div>
    </fieldset>
  )

  return (
    <Ctx.Provider value={show}>
      {children}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <Content onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}
          className={phone ? undefined : "!max-w-[580px] sm:!p-10"}>
          {state === "details" || state === "saving" ? (
            // Fits the dialog/sheet exactly: header and buttons stay put, only the questions scroll.
            <div className="flex max-h-[calc(92dvh-2.25rem-max(1.5rem,env(safe-area-inset-bottom))-2px)] flex-col sm:max-h-[calc(100dvh-7rem-2px)]">
              <div className="shrink-0">
                <p className="inline-flex items-center gap-2 text-[13.5px] font-medium text-primary-ink">
                  <span className="grid size-5 place-items-center rounded-full bg-primary text-primary-foreground"><CheckIcon className="size-3" strokeWidth={3} /></span>
                  You&apos;re on the waitlist
                </p>
                <DialogTitle className="mt-4 pr-10 sm:text-[28px]">Tell us about your fleet</DialogTitle>
                <DialogDescription>
                  Optional, and it takes under a minute. It helps us bring on the right fleets first. Pick as many as apply.
                </DialogDescription>
              </div>
              <form onSubmit={saveDetails} className="mt-3 flex min-h-0 flex-1 flex-col">
                <div className="relative -mx-6 flex min-h-0 flex-1 flex-col sm:-mx-10">
                  <div onScroll={onScroll} className="scroll-visible flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto overscroll-contain px-6 py-5 sm:pl-10 sm:pr-[30px]">
                    {chips("vehicles", "What kinds of vehicles do you run?", VEHICLES)}
                    {chips("uses", "How are they used?", USES)}
                    {chips("interests", "What would help you most?", INTERESTS)}
                    <label className="flex flex-col gap-3 text-[14.5px] font-medium text-foreground">Anything else we should know?
                      <textarea name="note" maxLength={500} rows={3} placeholder="What you use today, or what you'd like Canary to do"
                        className={cn(field, "h-auto resize-none py-3 font-normal leading-[1.5]")} />
                    </label>
                  </div>
                  {/* Edge fades, clear of the scrollbar on the right. */}
                  <span aria-hidden className={cn("pointer-events-none absolute left-0 right-3 top-0 h-8 bg-gradient-to-b from-card to-transparent transition-opacity duration-200", edges.top ? "opacity-100" : "opacity-0")} />
                  <span aria-hidden className={cn("pointer-events-none absolute bottom-0 left-0 right-3 h-12 bg-gradient-to-t from-card to-transparent transition-opacity duration-200", edges.bottom ? "opacity-100" : "opacity-0")} />
                </div>
                <p aria-live="polite" className="min-h-0 pt-3 text-[14px] text-primary-ink empty:hidden">{error ?? ""}</p>
                <div className="flex shrink-0 items-center gap-2 pt-4 sm:justify-end">
                  <button type="button" onClick={() => { track("waitlist_details_skipped"); setState("done") }}
                    className="h-12 shrink-0 rounded-[10px] border border-input px-5 text-[15px] text-muted-foreground transition-colors hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-11">Skip for now</button>
                  <button type="submit" disabled={state === "saving"}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[10px] bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:h-11 sm:flex-none">
                    {state === "saving" && <LoaderIcon className="size-4 animate-spin" />}
                    {state === "saving" ? "Saving…" : "Save answers"}
                  </button>
                </div>
              </form>
            </div>
          ) : state === "done" ? (
            <div className="py-2">
              <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary"><CheckIcon className="size-5" /></span>
              <DialogTitle className="mt-5">{rejoin === "sent" ? "Check your email" : rejoin === "failed" ? "Almost there" : "You're on the list"}</DialogTitle>
              <DialogDescription>
                {rejoin === "sent" ? "You unsubscribed from our emails before, so we've emailed you a link to confirm you want back on the waitlist."
                  : rejoin === "failed" ? "You unsubscribed from our emails before, and we couldn't send the confirmation link just now. Try again another day, or email us."
                  : <>
                      We&apos;ll be in touch as Canary opens up, with updates along the way.
                      {notes === "sent" && " To get the Canary Newsletter too, click the link we just emailed you."}
                      {notes === "failed" && " We couldn't send the Canary Newsletter confirmation just now; tick the box again another day."}
                    </>}
              </DialogDescription>
            </div>
          ) : (
            <>
              <DialogTitle className="pr-10 sm:text-[28px]">Join the waitlist</DialogTitle>
              <DialogDescription>We&apos;re bringing on a small number of fleets first. Tell us about yours.</DialogDescription>
              <form onSubmit={submit} onInput={() => setDirty(true)} className="mt-7 flex flex-col gap-4 sm:mt-8 sm:gap-5" noValidate={false}>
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
                      <button key={s.value} type="button" role="radio" aria-checked={size === s.value} onClick={() => { setSize(size === s.value ? "" : s.value); setDirty(true) }}
                        className={cn("h-11 rounded-xl border text-[14px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          size === s.value ? "border-primary bg-primary/10 text-foreground" : "border-input text-muted-foreground hover:border-foreground/30 hover:text-foreground")}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-[1.5] text-muted-foreground">
                  <input name="agree" type="checkbox" required className="mt-[3px] size-4 shrink-0 cursor-pointer rounded border-input accent-[hsl(var(--primary))]" />
                  <span>
                    I agree to the{" "}
                    <Link href="/terms" target="_blank" rel="noopener" className="text-foreground underline underline-offset-2 hover:text-primary-ink">Terms</Link>
                    {" "}and{" "}
                    <Link href="/privacy" target="_blank" rel="noopener" className="text-foreground underline underline-offset-2 hover:text-primary-ink">Privacy Policy</Link>,
                    {" "}and that Canary can email me about early access and updates, and with questions about my fleet. Unsubscribe anytime.
                  </span>
                </label>
                <label className="flex cursor-pointer items-start gap-3 text-[14px] text-muted-foreground">
                  <input name="newsletter" type="checkbox" className="mt-[3px] size-4 shrink-0 cursor-pointer rounded border-input accent-[hsl(var(--primary))]" />
                  <span>Also send me the Canary Newsletter <span className="text-muted-foreground/80">(optional)</span>. We&apos;ll email you to confirm.</span>
                </label>
                {/* Honeypot, hidden from people and screen readers. */}
                <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
                <p aria-live="polite" className="min-h-0 text-[14px] text-primary-ink empty:hidden">{error ?? ""}</p>
                {leaving && (
                  <div role="alertdialog" aria-labelledby="wl-leave" className="rounded-xl border border-border bg-background p-4">
                    <p id="wl-leave" className="text-[14.5px] font-medium text-foreground">Leave without joining?</p>
                    <p className="mt-1 text-[14px] text-muted-foreground">What you&apos;ve entered won&apos;t be saved.</p>
                    <div className="mt-3 flex gap-2">
                      <button type="button" autoFocus onClick={() => setLeaving(false)}
                        className="h-11 rounded-[10px] bg-foreground px-4 text-[14px] font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background">Keep going</button>
                      <button type="button" onClick={close}
                        className="h-11 rounded-[10px] border border-input px-4 text-[14px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Leave</button>
                    </div>
                  </div>
                )}
                <button type="submit" disabled={state === "sending"}
                  className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-[10px] bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card">
                  {state === "sending" && <LoaderIcon className="size-4 animate-spin" />}
                  {state === "sending" ? "Joining…" : "Join the waitlist"}
                </button>
              </form>
            </>
          )}
        </Content>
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
