"use client"

import Link from "next/link"
import { useEffect, useState } from "react"

import { PageHeader, container } from "@/components/basic/primitives"

const button =
  "inline-flex h-[46px] items-center rounded-full bg-primary px-6 text-[13.5px] font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background"

/* Confirms on arrival (a person's browser runs this; link scanners mostly
   don't), with a button as the fallback if that request fails. */
export function Confirm({ e, t, s }: { e: string; t: string; s: string }) {
  const [state, setState] = useState<"working" | "done" | "failed">("working")
  const [error, setError] = useState("")

  const run = async () => {
    setState("working")
    try {
      const r = await fetch("/api/waitlist/confirm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ e, t, s }) })
      const j = await r.json().catch(() => ({}))
      if (r.ok && j.ok) return setState("done")
      setError(j.error ?? "Couldn't confirm you right now. Try again in a minute.")
    } catch {
      setError("Couldn't reach us. Check your connection and try again.")
    }
    setState("failed")
  }

  useEffect(() => { void run() }, []) // eslint-disable-line react-hooks/exhaustive-deps

  if (state === "done")
    return (
      <>
        <PageHeader title="You’re subscribed to Canary Notes." lede="Thanks for confirming. You can reply to any of our emails to reach us, and unsubscribe from any of them." />
        <div className={`${container} pb-32`}><Link href="/" className={button}>Back to home</Link></div>
      </>
    )
  if (state === "failed")
    return (
      <>
        <PageHeader title="That didn’t work." lede={error} />
        <div className={`${container} pb-32`}><button type="button" onClick={run} className={button}>Try again</button></div>
      </>
    )
  return <PageHeader title="Confirming your subscription…" lede="One moment." />
}
