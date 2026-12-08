"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { PageHeader, container } from "@/components/basic/primitives"
import { site } from "@/lib/site"

const button =
  "inline-flex h-11 items-center rounded-[8px] bg-primary px-4 text-[14px] font-medium sm:h-10 text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"

/* Confirms on arrival (a person's browser runs this; link scanners mostly
   don't), with a button as the fallback if that request fails. */
export function Confirm({ p, e, t, s }: { p: string; e: string; t: string; s: string }) {
  const [state, setState] = useState<"working" | "done" | "failed">("working")
  const [purpose, setPurpose] = useState("n")
  const [error, setError] = useState("")

  const run = async () => {
    setState("working")
    try {
      const r = await fetch("/api/waitlist/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ p, e, t, s }) })
      const j = await r.json().catch(() => ({}))
      if (r.ok && j.ok) { setPurpose(j.purpose ?? p); return setState("done") }
      setError(j.error ?? "Couldn't confirm you right now. Try again in a minute.")
    } catch {
      setError("Couldn't reach us. Check your connection and try again.")
    }
    setState("failed")
  }

  useEffect(() => {
    const id = setTimeout(() => void run(), 0) // after mount, so StrictMode's double run confirms once
    return () => clearTimeout(id)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (state === "done")
    return (
      <>
        <PageHeader
          title={purpose === "n" ? "You’re subscribed to the Canary Newsletter." : purpose === "wn" ? "You’re back on the waitlist, with the Canary Newsletter." : "You’re back on the waitlist."}
          lede={`Thanks for confirming. Every email from us has a link to leave the waitlist, and you can reach us at ${site.email}.`}
        />
        <div className={`${container} pb-20 lg:pb-16`}><Link href="/" className={button}>Back to home</Link></div>
      </>
    )
  if (state === "failed")
    return (
      <>
        <PageHeader title="That didn’t work." lede={error} />
        <div className={`${container} pb-20 lg:pb-16`}><button type="button" onClick={run} className={button}>Try again</button></div>
      </>
    )
  return <PageHeader title="Confirming…" lede="One moment." />
}
