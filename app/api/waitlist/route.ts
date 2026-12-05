import { NextResponse, type NextRequest } from "next/server"

import { FROM, config, confirmEmail, confirmLink, resend } from "@/lib/waitlist"
import { site } from "@/lib/site"

/* Waitlist signups → Resend (see lib/waitlist.ts). The key never reaches the
   browser. Joining the waitlist takes effect at once; the optional Canary Notes
   box sends a confirm link, and a failure there never fails the signup. */

const SIZES = ["1-5", "6-20", "21-100", "100+"] as const
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const hits = new Map<string, number[]>() // per-IP, per server instance: a speed bump, not a wall

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status })

export async function POST(req: NextRequest) {
  const cfg = config()
  if (!cfg) return fail(503, "The waitlist isn't open yet. Email us instead.")

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown"
  const now = Date.now()
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 10 * 60_000)
  if (recent.length >= 5) return fail(429, "Too many tries. Give it a few minutes.")
  hits.set(ip, [...recent, now])

  let b: Record<string, unknown>
  try { b = await req.json() } catch { return fail(400, "Something went wrong. Try again.") }
  // Honeypot: people never see this field; bots fill it. Pretend it worked.
  if (typeof b.website === "string" && b.website) return NextResponse.json({ ok: true })

  const email = String(b.email ?? "").trim().toLowerCase()
  const organization = String(b.organization ?? "").trim()
  const fleetSize = String(b.fleetSize ?? "")
  if (!EMAIL.test(email) || email.length > 254) return fail(400, "Enter a valid email address.")
  if (organization.length < 2 || organization.length > 120) return fail(400, "Enter your organization's name.")
  if (fleetSize && !SIZES.includes(fleetSize as (typeof SIZES)[number])) return fail(400, "Pick a fleet size.")

  const properties = { organization, fleet_size: fleetSize || "Not given" }
  try {
    // Signing up again counts as asking again: details update and they're subscribed.
    try {
      await resend(cfg.key, "POST", "/contacts", { email, unsubscribed: false, properties, segments: [{ id: cfg.segment }] })
    } catch {
      const who = encodeURIComponent(email)
      await resend(cfg.key, "PATCH", `/contacts/${who}`, { unsubscribed: false, properties })
      await resend(cfg.key, "POST", `/contacts/${who}/segments/${encodeURIComponent(cfg.segment)}`).catch(() => {}) // already in it
    }
  } catch (e) {
    console.error("waitlist: Resend request failed", (e as Error).message)
    return fail(502, "Couldn't add you right now. Try again in a minute.")
  }

  let newsletter: "no" | "sent" | "failed" = "no"
  if (b.newsletter === true) {
    try {
      const { html, text } = confirmEmail(confirmLink(cfg.secret, email))
      await resend(cfg.key, "POST", "/emails", {
        from: FROM, to: [email], reply_to: site.email, subject: "Confirm your Canary Notes subscription", html, text,
        tags: [{ name: "kind", value: "notes_confirm" }],
      })
      newsletter = "sent"
    } catch (e) {
      // Most likely the free plan's 100-a-day cap. The waitlist signup above still stands.
      console.error("waitlist: Notes confirm email failed", (e as Error).message)
      newsletter = "failed"
    }
  }
  return NextResponse.json({ ok: true, newsletter })
}
