"use client"

import { useEffect, useState } from "react"
import { CheckIcon, LoaderIcon } from "lucide-react"

import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { SheetContent } from "@/components/ui/sheet"
import { usePhone } from "@/components/waitlist/use-phone"
import { site } from "@/lib/site"
import { cn } from "@/lib/utils"

/* "Leave the waitlist" from an email lands on the home page as /?leave&e=…&t=…&s=…
   and opens this dialog (a sheet on phones), styled like the waitlist dialog.
   The signed bits are read once and wiped from the address bar. Nothing is sent
   until the button is pressed, so a mail scanner opening the link removes nobody. */
export function LeaveDialog() {
  const [link, setLink] = useState<{ e: string; t: string; s: string } | null>(null)
  const [open, setOpen] = useState(false)
  const [state, setState] = useState<"ask" | "working" | "done" | "failed">("ask")
  const [error, setError] = useState("")
  const phone = usePhone()
  const Content = phone ? SheetContent : DialogContent

  useEffect(() => {
    const q = new URLSearchParams(window.location.search)
    if (!q.has("leave")) return
    const found = { e: q.get("e") ?? "", t: q.get("t") ?? "", s: q.get("s") ?? "" }
    // Deferred, so React's dev double-run doesn't wipe the address before the dialog opens.
    const id = setTimeout(() => {
      for (const k of ["leave", "e", "t", "s"]) q.delete(k)
      window.history.replaceState(null, "", window.location.pathname + (q.size ? `?${q}` : "") + window.location.hash)
      setLink(found); setOpen(true)
    }, 0)
    return () => clearTimeout(id)
  }, [])

  const leave = async () => {
    if (!link) return
    setState("working")
    try {
      const r = await fetch("/api/waitlist/leave", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(link) })
      const j = await r.json().catch(() => ({}))
      if (r.ok && j.ok) return setState("done")
      setError(j.error ?? "Couldn't take you off the list right now. Try again in a minute.")
    } catch {
      setError("Couldn't reach us. Check your connection and try again.")
    }
    setState("failed")
  }

  const bar = "-mx-6 mt-6 flex shrink-0 items-center gap-3 border-t border-border px-6 pt-4 sm:-mx-8 sm:-mb-8 sm:rounded-b-[16px] sm:bg-foreground/[0.02] sm:px-8 sm:pb-4"
  const secondary = "h-12 shrink-0 rounded-[8px] border border-input px-5 text-[15px] text-foreground transition-colors hover:border-foreground/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:h-10 sm:px-4 sm:text-[14px]"
  const primary = "inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[8px] bg-primary px-6 text-[15px] font-medium text-primary-foreground transition-opacity hover:opacity-90 disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:h-10 sm:flex-none sm:px-5 sm:text-[14px]"

  return (
    <Dialog open={open} onOpenChange={(o) => { if (state !== "working") setOpen(o) }}>
      <Content onPointerDownOutside={(e) => e.preventDefault()} onOpenAutoFocus={(e) => e.preventDefault()} className={phone ? undefined : "!max-w-[480px] !rounded-[16px] sm:!p-8"}>
        {state === "done" ? (
          <>
            <span className="grid size-11 place-items-center rounded-full bg-primary/10 text-primary"><CheckIcon className="size-5" /></span>
            <DialogTitle className="mt-5 pr-12">You’ve left the waitlist</DialogTitle>
            <DialogDescription>You won’t get any more emails from Canary. Changed your mind? You can join again anytime.</DialogDescription>
            <div className={cn(bar, "justify-end")}>
              <button type="button" onClick={() => setOpen(false)} className={secondary}>Close</button>
            </div>
          </>
        ) : (
          <>
            <p className="text-[12.5px] text-muted-foreground">Canary waitlist</p>
            <DialogTitle className="mt-2 pr-12">{state === "failed" ? "That didn’t work" : "Leave the waitlist?"}</DialogTitle>
            <DialogDescription>
              {state === "failed"
                ? <>{error} You can also email <a href={`mailto:${site.email}`} className="text-foreground underline underline-offset-2">{site.email}</a>.</>
                : "You’ll stop getting emails from Canary, including early access news. You can join again anytime."}
            </DialogDescription>
            <div className={cn(bar, "justify-between")}>
              <button type="button" onClick={() => setOpen(false)} disabled={state === "working"} className={secondary}>Stay on the list</button>
              <button type="button" onClick={leave} disabled={state === "working"} className={primary}>
                {state === "working" && <LoaderIcon aria-hidden className="size-4 animate-spin" />}
                {state === "working" ? "Leaving…" : state === "failed" ? "Try again" : "Leave the waitlist"}
              </button>
            </div>
          </>
        )}
      </Content>
    </Dialog>
  )
}
