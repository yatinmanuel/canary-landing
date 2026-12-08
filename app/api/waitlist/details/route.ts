import { NextResponse, type NextRequest } from "next/server"

import { checkLink, config, resend } from "@/lib/waitlist"
import { INTERESTS, OTHER, OTHER_MAX, USES, VEHICLES } from "@/lib/waitlist-options"

/* Saves the fleet questions from the waitlist's second step onto the
   Resend contact. Only the browser that just signed up holds the token (signed,
   purpose "d", a week old at most), so nobody can edit someone else's answers.
   Every answer must come from the form's own list, or be "Other" with a
   short typed answer; the note is free text. */

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status })
const pick = (v: unknown, allowed: string[]) =>
  Array.isArray(v) && v.every((x) => typeof x === "string" && allowed.includes(x)) ? [...new Set(v as string[])] : null

export async function POST(req: NextRequest) {
  const cfg = config()
  if (!cfg) return fail(503, "The waitlist isn't open yet.")
  let b: Record<string, unknown>
  try { b = await req.json() } catch { return fail(400, "Something went wrong. Try again.") }
  const link = checkLink(cfg.secret, "d", String(b.e ?? ""), String(b.t ?? ""), String(b.s ?? ""))
  if (!link) return fail(400, "This form has expired. Your spot on the waitlist is safe; you can close this window.")

  const vehicles = pick(b.vehicles ?? [], [...VEHICLES, OTHER]), uses = pick(b.uses ?? [], [...USES, OTHER]), interests = pick(b.interests ?? [], [...INTERESTS, OTHER])
  const tidy = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim()
  const note = tidy(b.note)
  const other = (b.other && typeof b.other === "object" ? b.other : {}) as Record<string, unknown>
  if (!vehicles || !uses || !interests || note.length > 500) return fail(400, "Something went wrong. Try again.")
  // "Other" needs its typed answer, which replaces the bare word when saved.
  const lists = { vehicles, uses, interests }
  for (const [k, list] of Object.entries(lists)) {
    if (!list.includes(OTHER)) continue
    const text = tidy(other[k])
    if (!text) return fail(400, "Type your answer next to Other, or untick it.")
    if (text.length > OTHER_MAX) return fail(400, "Something went wrong. Try again.")
    list[list.indexOf(OTHER)] = `${OTHER}: ${text}`
  }
  // Vehicle types and use are required; what would help and the note stay optional.
  if (!vehicles.length || !uses.length) return fail(400, "Pick at least one vehicle type and one use.")

  const properties: Record<string, string> = {}
  properties.vehicle_types = vehicles.join(", ")
  properties.fleet_use = uses.join(", ")
  if (interests.length) properties.interests = interests.join(", ")
  if (note) properties.fleet_notes = note

  try {
    await resend(cfg.key, "PATCH", `/contacts/${encodeURIComponent(link.email)}`, { properties })
  } catch (e) {
    console.error("waitlist details: Resend request failed", (e as Error).message)
    return fail(502, "Couldn't save your answers. Try again in a minute.")
  }
  return NextResponse.json({ ok: true })
}
