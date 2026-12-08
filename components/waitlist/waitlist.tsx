"use client"

import Link from "next/link"
import { createContext, useCallback, useContext, useRef, useState, useSyncExternalStore, type ReactNode, type UIEvent } from "react"
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, ChevronDownIcon, LoaderIcon } from "lucide-react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { SheetContent } from "@/components/ui/sheet"
import { track } from "@/components/analytics/posthog"
import { cn } from "@/lib/utils"
import { INTERESTS, OTHER, OTHER_MAX, USES, VEHICLES } from "@/lib/waitlist-options"

/* The waitlist lives in one dialog for the whole page; any WaitlistButton
   opens it. (`from` names the button, sent to analytics.)
   A centred dialog on wider screens, a bottom sheet on phones. Clicking outside
   never closes it, and once something is typed, X or Esc asks before throwing
   it away, so a stray tap can't lose a half-filled form.
   Joining needs a ticked Terms and Privacy box. Once they're on the list, an
   optional second step asks a few questions about the fleet; vehicles and uses
   are required, Back returns to step 1 refilled, and the answers are saved with a signed token from the signup. */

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
  "h-11 w-full rounded-[8px] border border-input bg-background px-3.5 text-[15px] font-normal sm:h-10 text-foreground outline-none transition-colors placeholder:text-muted-foreground/80 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30"

export function WaitlistProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<"idle" | "sending" | "details" | "saving" | "done">("idle")
  const [token, setToken] = useState<{ e: string; t: string; s: string } | null>(null) // lets step 2 save answers
  const [from, setFrom] = useState("")
  const [entry, setEntry] = useState<Record<string, string | boolean> | null>(null) // step 1 as sent, refilled on Back
  const [note, setNote] = useState("")
  const [other, setOther] = useState<Record<"vehicles" | "uses" | "interests", string>>({ vehicles: "", uses: "", interests: "" }) // typed "Other" answers
  const [agree, setAgree] = useState(false) // Next stays greyed out until the Terms box is ticked
  const [dir, setDir] = useState<"" | "fwd" | "back">("") // which way the last step change went, for the slide
  const { fit, measure } = useFitHeight()
  const questions = useRef<HTMLDivElement>(null) // step 2's scrolling list, nudged by the arrow
  const [sizeMissing, setSizeMissing] = useState(false) // step 1 was submitted without a fleet size
  const [missing, setMissing] = useState(false) // step 2 was submitted with a required question unanswered
  const [answers, setAnswers] = useState<Record<"vehicles" | "uses" | "interests", string[]>>({ vehicles: [], uses: [], interests: [] })
  const [error, setError] = useState<string | null>(null)
  const [size, setSize] = useState("")
  const [rejoin, setRejoin] = useState<"" | "sent" | "failed">("") // set when they had unsubscribed before
  const [dirty, setDirty] = useState(false) // anything typed or picked yet
  const [leaving, setLeaving] = useState(false) // showing "Leave without joining?"
  const [edges, setEdges] = useState({ top: false, bottom: true }) // which edges of step 2's questions to fade
  const phone = usePhone()
  const Content = phone ? SheetContent : DialogContent

  const close = () => {
    setOpen(false); setLeaving(false); setDirty(false); setDir(""); setAgree(false)
    if (token || state === "done" || state === "details" || state === "saving") {
      setState("idle"); setSize(""); setEntry(null); setNote(""); setOther({ vehicles: "", uses: "", interests: "" }); setRejoin(""); setToken(null); setAnswers({ vehicles: [], uses: [], interests: [] }); setEdges({ top: false, bottom: true }); setMissing(false); setSizeMissing(false)
    }
  }
  // X and Esc land here; with a half-filled form, ask first.
  const onOpenChange = (o: boolean) => {
    if (o) return setOpen(true)
    if (dirty && !token && (state === "idle" || state === "sending")) return setLeaving(true) // after Back they're already on the list
    close()
  }

  const show = (where: string) => {
    setFrom(where); setError(null); setOpen(true)
    track("waitlist_opened", { from: where })
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const f = new FormData(e.currentTarget)
    if (!size) { setSizeMissing(true); setError("Pick how many cars are in your fleet."); return }
    const sent = { email: String(f.get("email") ?? ""), organization: String(f.get("organization") ?? ""), fleetSize: size, agree: f.get("agree") === "on" }
    // Back then Next with nothing changed: they're already on the list, so just return to step 2.
    if (token && entry && Object.entries(sent).every(([k, v]) => entry[k] === v)) { setError(null); setDir("fwd"); setState("details"); return }
    setState("sending"); setError(null)
    try {
      const r = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...sent, website: f.get("website") }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok) { setError(j.error ?? "Couldn't add you right now. Try again in a minute."); setState("idle"); return }
      track("waitlist_submitted", { from, fleet_size: size || "not_given", rejoin: j.rejoin || "no" })
      setRejoin(j.rejoin ?? ""); setToken(j.details ?? null); setEntry(sent)
      setDir("fwd"); setState(j.details ? "details" : "done")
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

  const toggle = (k: keyof typeof answers, v: string) => {
    setAnswers((a) => ({ ...a, [k]: a[k].includes(v) ? a[k].filter((x) => x !== v) : [...a[k], v] }))
    setError(null)
  }

  async function saveDetails(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const text = note.trim()
    if (!token) return setState("done")
    const blankOther = (Object.keys(answers) as (keyof typeof answers)[]).some((k) => answers[k].includes(OTHER) && !other[k].trim())
    if (!answers.vehicles.length || !answers.uses.length || blankOther) {
      setMissing(true); setError(blankOther ? "Type your answer next to Other, or untick it." : "Pick at least one vehicle type and one use.")
      // Bring the first unanswered question into view once it's marked.
      const form = e.currentTarget
      requestAnimationFrame(() => form.querySelector("fieldset[aria-invalid]")?.scrollIntoView({ block: "nearest", behavior: "smooth" }))
      return
    }
    setState("saving"); setError(null)
    try {
      const r = await fetch("/api/waitlist/details", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...token, ...answers, other, note: text }),
      })
      const j = await r.json().catch(() => ({}))
      if (!r.ok || !j.ok) { setError(j.error ?? "Couldn't save your answers. Try again in a minute."); setState("details"); return }
      track("waitlist_details_saved", { vehicles: answers.vehicles.length, uses: answers.uses.length, interests: answers.interests.length, note: text.length > 0 })
      setDir("fwd"); setState("done")
    } catch {
      setError("You seem to be offline. Try again."); setState("details")
    }
  }

  // A question as a grid of tick-box tiles; any number can be picked.
  const chips = (k: keyof typeof answers, legend: string, options: string[], optional = false) => {
    const otherOn = answers[k].includes(OTHER)
    const otherBlank = missing && otherOn && !other[k].trim()
    const invalid = (missing && !optional && !answers[k].length) || otherBlank
    return (
    <fieldset className="flex flex-col" aria-invalid={invalid || undefined}>
      <legend className="mb-3 text-[14.5px] font-medium text-foreground">
        {legend}
        {optional ? <span className="font-normal text-muted-foreground"> (optional)</span>
          : invalid && !otherBlank && <span className="font-normal text-primary-ink"> Pick at least one</span>}
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {[...options, OTHER].map((o) => {
          const on = answers[k].includes(o)
          return (
            <button key={o} type="button" aria-pressed={on} onClick={() => toggle(k, o)}
              className={cn("flex min-h-11 items-center gap-2.5 rounded-[8px] border px-3 py-2 text-left text-[13.5px] leading-[1.3] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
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
      {otherOn && (
        <input value={other[k]} onChange={(e) => { setOther((x) => ({ ...x, [k]: e.target.value })); setError(null) }}
          autoFocus maxLength={OTHER_MAX} aria-label={`${legend} Other`} aria-invalid={otherBlank || undefined} placeholder="Other: type your answer"
          className={cn(field, "mt-2 animate-in fade-in-0 slide-in-from-top-1 duration-150 motion-reduce:animate-none", otherBlank && "border-primary")} />
      )}
    </fieldset>
    )
  }

  return (
    <Ctx.Provider value={show}>
      {children}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <Content onPointerDownOutside={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()}
          className={phone ? "overflow-x-hidden" : "overflow-x-hidden !max-w-[540px] !rounded-[16px] sm:!p-8"}
          style={fit ? { height: fit.h, overflow: fit.moving ? "hidden" : undefined, transition: "height 220ms cubic-bezier(0.2, 0.8, 0.2, 1)" } : undefined}>
          <div ref={measure} className="flow-root shrink-0">
          {/* Each step remounts, sliding in from the side it came from. */}
          <div key={state === "details" || state === "saving" ? "details" : state === "done" ? "done" : "form"} className={cn(dir && "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200 motion-safe:ease-out",
            dir === "fwd" && "motion-safe:slide-in-from-right-10", dir === "back" && "motion-safe:slide-in-from-left-10")}>
          {state === "details" || state === "saving" ? (
            // Fits the dialog/sheet exactly: header and buttons stay put, only the questions scroll.
            <div className="flex max-h-[calc(92dvh-2.25rem-max(1.5rem,env(safe-area-inset-bottom))-2px)] flex-col sm:-mb-8 sm:max-h-[min(640px,calc(100dvh-4rem-2px))]">
              <div className="shrink-0">
                <p className="text-[12.5px] text-muted-foreground">Step 2 of 2</p>
                <DialogTitle className="mt-2 pr-12">Tell us about your fleet</DialogTitle>
                <DialogDescription>
                  It takes under a minute and helps us bring on the right fleets first. Pick as many as apply.
                </DialogDescription>
              </div>
              <form onSubmit={saveDetails} className="mt-3 flex min-h-0 flex-1 flex-col">
                <div className="relative -mx-6 flex min-h-0 flex-1 flex-col sm:-mx-8">
                  <div ref={questions} onScroll={onScroll} className="scroll-visible flex min-h-0 flex-1 flex-col gap-7 overflow-y-auto overscroll-contain px-6 py-5 sm:pl-8 sm:pr-[22px]">
                    {chips("vehicles", "What kinds of vehicles do you run?", VEHICLES)}
                    {chips("uses", "How are they used?", USES)}
                    {chips("interests", "What would help you most?", INTERESTS, true)}
                    <label className="flex flex-col gap-3 text-[14.5px] font-medium text-foreground"><span>Anything else we should know? <span className="font-normal text-muted-foreground">(optional)</span></span>
                      <textarea name="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} rows={5} placeholder="What you use today, or what you'd like Canary to do"
                        className={cn(field, "h-auto resize-none sm:h-auto py-3 font-normal leading-[1.5]")} />
                    </label>
                  </div>
                  {/* Edge fades, clear of the scrollbar on the right. */}
                  <span aria-hidden className={cn("pointer-events-none absolute left-0 right-3 top-0 h-16 bg-gradient-to-b from-card from-10% to-transparent transition-opacity duration-200", edges.top ? "opacity-100" : "opacity-0")} />
                  <span aria-hidden className={cn("pointer-events-none absolute bottom-0 left-0 right-3 h-24 bg-gradient-to-t from-card from-25% to-transparent transition-opacity duration-200", edges.bottom ? "opacity-100" : "opacity-0")} />
                  {/* More below: a dark fade and an arrow that scrolls about half a screen. */}
                  <button type="button" tabIndex={edges.bottom ? 0 : -1} aria-hidden={!edges.bottom} aria-label="Scroll down for more questions"
                    onClick={() => { const el = questions.current; if (el) el.scrollBy({ top: el.clientHeight * 0.6, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }) }}
                    className={cn("absolute bottom-3 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full border border-border bg-card text-muted-foreground shadow-dialog transition-[opacity,color,border-color] duration-200 hover:border-foreground/25 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                      edges.bottom ? "opacity-100" : "pointer-events-none opacity-0")}>
                    <ChevronDownIcon aria-hidden className="size-4" />
                  </button>
                </div>
                <p aria-live="polite" className="min-h-0 pt-3 text-[14px] text-primary-ink empty:hidden">{error ?? ""}</p>
                <div className="-mx-6 mt-auto flex shrink-0 items-center gap-3 border-t border-border px-6 pt-4 sm:-mx-8 sm:rounded-b-[16px] sm:bg-foreground/[0.02] sm:px-8 sm:pb-4 justify-between">
                  <button type="button" disabled={state === "saving"} onClick={() => { setError(null); setMissing(false); setDir("back"); setState("idle") }}
                    className="inline-flex h-12 shrink-0 items-center gap-2 rounded-[8px] border border-input px-5 text-[15px] text-foreground transition-colors hover:border-foreground/30 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:px-4 sm:text-[14px]">
                    <ArrowLeftIcon aria-hidden className="size-4" />Back
                  </button>
                  <button type="submit" disabled={state === "saving"}
                    className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[8px] bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:h-10 sm:flex-none sm:px-5 sm:text-[14px]">
                    {state === "saving" && <LoaderIcon className="size-4 animate-spin" />}
                    {state === "saving" ? "Saving…" : "Finish"}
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
                  : "We'll be in touch as Canary opens up, with updates along the way."}
              </DialogDescription>
            </div>
          ) : (
            <>
              <p className="text-[12.5px] text-muted-foreground">Step 1 of 2</p>
              <DialogTitle className="mt-2 pr-12">Join the waitlist</DialogTitle>
              <DialogDescription>We&apos;re bringing on a small number of fleets first. Tell us about yours.</DialogDescription>
              <form onSubmit={submit} onInput={() => setDirty(true)} className="mt-6 flex flex-col gap-4" noValidate={false}>
                <label className="flex flex-col gap-1.5 text-[13.5px] font-medium text-foreground">Work email
                  <input name="email" type="email" required defaultValue={String(entry?.email ?? "")} autoComplete="email" placeholder="you@company.com" className={field} />
                </label>
                <label className="flex flex-col gap-1.5 text-[13.5px] font-medium text-foreground">Organization
                  <input name="organization" required minLength={2} maxLength={120} defaultValue={String(entry?.organization ?? "")} autoComplete="organization" placeholder="Company or fleet name" className={field} />
                </label>
                <fieldset className="flex flex-col gap-2" aria-invalid={(sizeMissing && !size) || undefined}>
                  <legend className="mb-1.5 text-[13.5px] font-medium text-foreground">Cars in your fleet{sizeMissing && !size && <span className="font-normal text-primary-ink"> Pick one</span>}</legend>
                  <div className="relative grid grid-cols-4 gap-1 rounded-[10px] border border-input bg-foreground/[0.03] p-1" role="radiogroup">
                    {/* One pill slides under the picked size: a quarter of the track less the gaps, moved one cell (plus a gap) per step. */}
                    <span aria-hidden className={cn("absolute bottom-1 left-1 top-1 w-[calc((100%-1.25rem)/4)] rounded-[6px] bg-foreground/[0.12] shadow-[inset_0_0_0_1px_hsl(var(--foreground)/0.14)] transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none",
                      size ? "opacity-100" : "opacity-0")}
                      style={{ transform: `translateX(calc(${Math.max(0, SIZES.findIndex((s) => s.value === size))} * (100% + 0.25rem)))` }} />
                    {SIZES.map((s) => (
                      <button key={s.value} type="button" role="radio" aria-checked={size === s.value} onClick={() => { setSize(size === s.value ? "" : s.value); setDirty(true); setSizeMissing(false); setError(null) }}
                        className={cn("relative flex h-9 items-center justify-center rounded-[6px] text-[14px] leading-none tabular-nums sm:pt-[2px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-8",
                          size === s.value ? "font-medium text-foreground" : "text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground")}>
                        {s.label}
                      </button>
                    ))}
                  </div>
                </fieldset>
                <label className="flex cursor-pointer items-start gap-3 text-[14px] leading-[1.5] text-muted-foreground">
                  <input name="agree" type="checkbox" required checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-[3px] size-4 shrink-0 cursor-pointer rounded border-input accent-[hsl(var(--primary))]" />
                  <span>
                    I agree to the{" "}
                    <Link href="/terms" target="_blank" rel="noopener" className="text-foreground underline underline-offset-2 hover:text-primary-ink">Terms</Link>
                    {" "}and{" "}
                    <Link href="/privacy" target="_blank" rel="noopener" className="text-foreground underline underline-offset-2 hover:text-primary-ink">Privacy Policy</Link>,
                    {" "}and that Canary can email me about early access and updates, and with questions about my fleet. Unsubscribe anytime.
                  </span>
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
                        className="h-11 rounded-[8px] bg-foreground px-4 text-[14px] font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background">Keep going</button>
                      <button type="button" onClick={close}
                        className="h-11 rounded-[8px] border border-input px-4 text-[14px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Leave</button>
                    </div>
                  </div>
                )}
                {/* Cancel goes through onOpenChange, so a half-filled form still asks first. */}
                <div className="-mx-6 mt-auto flex shrink-0 items-center gap-3 border-t border-border px-6 pt-4 sm:-mx-8 sm:-mb-8 sm:rounded-b-[16px] sm:bg-foreground/[0.02] sm:px-8 sm:pb-4 justify-between">
                  <button type="button" onClick={() => onOpenChange(false)}
                    className="h-12 shrink-0 rounded-[8px] border border-input px-5 text-[15px] text-foreground transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:px-4 sm:text-[14px]">Cancel</button>
                  <button type="submit" disabled={state === "sending" || !agree} data-off={!agree}
                    className="group inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[8px] bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-[opacity,background-color,color] hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60 data-[off=true]:bg-foreground/10 data-[off=true]:text-muted-foreground data-[off=true]:opacity-100 data-[off=true]:hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:h-10 sm:flex-none sm:px-5 sm:text-[14px]">
                    {state === "sending" ? <><LoaderIcon className="size-4 animate-spin" />Joining…</>
                      : <>Next<ArrowRightIcon aria-hidden className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" /></>}
                  </button>
                </div>
              </form>
            </>
          )}
          </div>
          </div>
        </Content>
      </Dialog>
    </Ctx.Provider>
  )
}

/* The dialog eases to the height of what's inside it (a step change, an error
   line) instead of jumping. The wrapper is measured, and the box (the element
   it's positioned in) gets that height plus its own padding and borders. */
function useFitHeight() {
  const [fit, setFit] = useState<{ h: number; moving: boolean } | null>(null)
  const ro = useRef<ResizeObserver | null>(null)
  const measure = useCallback((el: HTMLDivElement | null) => {
    ro.current?.disconnect(); ro.current = null
    if (!el) { setFit(null); return }
    let first = true, timer = 0
    ro.current = new ResizeObserver(() => {
      const box = el.offsetParent as HTMLElement | null
      if (!box) return
      const cs = getComputedStyle(box)
      const h = parseFloat(cs.borderTopWidth) + el.offsetTop + el.offsetHeight + parseFloat(cs.paddingBottom) + parseFloat(cs.borderBottomWidth)
      const still = first || matchMedia("(prefers-reduced-motion: reduce)").matches
      first = false
      setFit({ h, moving: !still })
      clearTimeout(timer)
      if (!still) timer = window.setTimeout(() => setFit((f) => f && { ...f, moving: false }), 300)
    })
    ro.current.observe(el)
  }, [])
  return { fit, measure }
}

export function WaitlistButton({ from, children = "Join the waitlist", arrow = false, className = "" }: { from: string; children?: ReactNode; arrow?: boolean; className?: string }) {
  const open = useContext(Ctx)
  return (
    <button type="button" onClick={() => open(from)}
      className={cn("group inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[8px] bg-foreground px-4 text-[13.5px] font-medium text-background transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background sm:h-10", className)}>
      {children}
      {arrow && <ArrowRightIcon aria-hidden className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />}
    </button>
  )
}
