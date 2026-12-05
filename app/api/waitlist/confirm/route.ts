import { NextResponse, type NextRequest } from "next/server"

import { checkLink, config, resend } from "@/lib/waitlist"

/* Confirms a Canary Notes subscription from the signed link in the confirm
   email (see lib/waitlist.ts): opts the contact into the Notes topic. It's a POST made by the /waitlist/confirm page, so mail
   scanners that open links ahead of the reader don't confirm anyone. */

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status })

export async function POST(req: NextRequest) {
  const cfg = config()
  if (!cfg) return fail(503, "The waitlist isn't open yet.")
  let b: Record<string, unknown>
  try { b = await req.json() } catch { return fail(400, "That link doesn't look right.") }
  const email = checkLink(cfg.secret, String(b.e ?? ""), String(b.t ?? ""), String(b.s ?? ""))
  if (!email) return fail(400, "That link has expired or doesn't look right. Tick the Canary Notes box on the waitlist form again and we'll send a new one.")
  try {
    const who = encodeURIComponent(email)
    await resend(cfg.key, "PATCH", `/contacts/${who}`, { unsubscribed: false })
    await resend(cfg.key, "PATCH", `/contacts/${who}/topics`, [{ id: cfg.notes, subscription: "opt_in" }])
  } catch (e) {
    console.error("waitlist confirm: Resend request failed", (e as Error).message)
    return fail(502, "Couldn't confirm you right now. Try the link again in a minute.")
  }
  return NextResponse.json({ ok: true })
}
