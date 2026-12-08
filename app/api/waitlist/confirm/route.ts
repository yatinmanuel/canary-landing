import { NextResponse, type NextRequest } from "next/server"

import { checkLink, config, consentRecord, resend } from "@/lib/waitlist"

/* Confirms from a signed link (see lib/waitlist.ts): n opts the contact into the
   Newsletter topic; w puts someone who had unsubscribed back on the waitlist with
   a fresh consent record; wn does both. It's a POST made by the /waitlist/confirm page, so mail
   scanners that open links ahead of the reader don't confirm anyone. */

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status })

export async function POST(req: NextRequest) {
  const cfg = config()
  if (!cfg) return fail(503, "The waitlist isn't open yet.")
  let b: Record<string, unknown>
  try { b = await req.json() } catch { return fail(400, "That link doesn't look right.") }
  const link = checkLink(cfg.secret, String(b.p ?? ""), String(b.e ?? ""), String(b.t ?? ""), String(b.s ?? ""))
  if (!link) return fail(400, "That link has expired or doesn't look right. Fill in the waitlist form again and we'll send a new one.")
  const { email, purpose } = link
  if (purpose === "d" || purpose === "u") return fail(400, "That link doesn't look right.") // u goes to /api/waitlist/leave
  const now = new Date()
  try {
    const who = encodeURIComponent(email)
    if (purpose !== "n") {
      await resend(cfg.key, "PATCH", `/contacts/${who}`, { unsubscribed: false, properties: consentRecord(now) })
      await resend(cfg.key, "POST", `/contacts/${who}/segments/${encodeURIComponent(cfg.segment)}`).catch(() => {}) // already in it
    }
    if (purpose !== "w") {
      await resend(cfg.key, "PATCH", `/contacts/${who}`, { unsubscribed: false, properties: { newsletter_confirmed_at: now.toISOString() } })
      await resend(cfg.key, "PATCH", `/contacts/${who}/topics`, [{ id: cfg.notes, subscription: "opt_in" }])
    }
  } catch (e) {
    console.error("waitlist confirm: Resend request failed", (e as Error).message)
    return fail(502, "Couldn't confirm you right now. Try the link again in a minute.")
  }
  return NextResponse.json({ ok: true, purpose })
}
