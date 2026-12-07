import { NextResponse, type NextRequest } from "next/server"

import { checkLink, config, resend } from "@/lib/waitlist"
import { INTERESTS, USES, VEHICLES } from "@/lib/waitlist-options"

/* Saves the optional fleet questions from the waitlist's second step onto the
   Resend contact. Only the browser that just signed up holds the token (signed,
   purpose "d", a week old at most), so nobody can edit someone else's answers.
   Every answer must come from the form's own list; the note is free text. */

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status })
const pick = (v: unknown, allowed: string[]) =>
  Array.isArray(v) && v.every((x) => typeof x === "string" && allowed.includes(x)) ? [...new Set(v as string[])] : null

export async function POST(req: NextRequest) {
  const cfg = config()
  if (!cfg) return fail(503, "The waitlist isn't open yet.")
  let b: Record<string, unknown>
  try { b = await req.json() } catch { return fail(400, "Something went wrong. Try again, or skip.") }
  const link = checkLink(cfg.secret, "d", String(b.e ?? ""), String(b.t ?? ""), String(b.s ?? ""))
  if (!link) return fail(400, "This form has expired. Your spot on the waitlist is safe; skip this step.")

  const vehicles = pick(b.vehicles ?? [], VEHICLES), uses = pick(b.uses ?? [], USES), interests = pick(b.interests ?? [], INTERESTS)
  const note = String(b.note ?? "").replace(/\s+/g, " ").trim()
  if (!vehicles || !uses || !interests || note.length > 500) return fail(400, "Something went wrong. Try again, or skip.")

  const properties: Record<string, string> = {}
  if (vehicles.length) properties.vehicle_types = vehicles.join(", ")
  if (uses.length) properties.fleet_use = uses.join(", ")
  if (interests.length) properties.interests = interests.join(", ")
  if (note) properties.fleet_notes = note
  if (!Object.keys(properties).length) return NextResponse.json({ ok: true })

  try {
    await resend(cfg.key, "PATCH", `/contacts/${encodeURIComponent(link.email)}`, { properties })
  } catch (e) {
    console.error("waitlist details: Resend request failed", (e as Error).message)
    return fail(502, "Couldn't save your answers. Try again, or skip.")
  }
  return NextResponse.json({ ok: true })
}
