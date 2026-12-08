import { NextResponse, type NextRequest } from "next/server"

import { checkLink, config, resend } from "@/lib/waitlist"

/* Takes someone off the waitlist from the signed "Leave the waitlist" link in
   their emails. The contact is marked unsubscribed rather than deleted, so
   Broadcasts skip them and signing up again asks them to confirm first; a full
   deletion is still done by hand when someone asks for one. It's a POST made by
   a button on /waitlist/leave, so mail scanners opening the link remove nobody. */

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status })

export async function POST(req: NextRequest) {
  const cfg = config()
  if (!cfg) return fail(503, "The waitlist isn't open yet.")
  let b: Record<string, unknown>
  try { b = await req.json() } catch { return fail(400, "That link doesn't look right.") }
  const link = checkLink(cfg.secret, "u", String(b.e ?? ""), String(b.t ?? ""), String(b.s ?? ""))
  if (!link) return fail(400, "That link doesn't look right. Email us and we'll take you off the list.")
  try {
    await resend(cfg.key, "PATCH", `/contacts/${encodeURIComponent(link.email)}`, { unsubscribed: true })
  } catch (e) {
    if ((e as { status?: number }).status === 404) return NextResponse.json({ ok: true }) // already gone
    console.error("waitlist leave: Resend request failed", (e as Error).message)
    return fail(502, "Couldn't take you off the list right now. Try again in a minute.")
  }
  return NextResponse.json({ ok: true })
}
