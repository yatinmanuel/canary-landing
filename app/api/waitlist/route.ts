import { NextResponse, type NextRequest } from "next/server"

/* Waitlist signups → Kit (formerly ConvertKit). The key never reaches the
   browser. Kit's form sends the confirmation email (double opt-in), so a
   signup only counts once the person confirms. */

const SIZES = ["1-5", "6-20", "21-100", "100+"] as const
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const hits = new Map<string, number[]>() // per-IP, per server instance: a speed bump, not a wall

const fail = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status })

export async function POST(req: NextRequest) {
  const key = process.env.KIT_API_KEY
  const form = process.env.KIT_FORM_ID
  if (!key || !form) return fail(503, "The waitlist isn't open yet. Email us instead.")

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

  const headers = { "Content-Type": "application/json", "X-Kit-Api-Key": key }
  try {
    const sub = await fetch("https://api.kit.com/v4/subscribers", {
      method: "POST", headers,
      body: JSON.stringify({ email_address: email, fields: { organization, fleet_size: fleetSize || "Not given" } }),
    })
    if (!sub.ok) throw new Error(`subscriber ${sub.status}`)
    const add = await fetch(`https://api.kit.com/v4/forms/${encodeURIComponent(form)}/subscribers`, {
      method: "POST", headers, body: JSON.stringify({ email_address: email }),
    })
    if (!add.ok) throw new Error(`form ${add.status}`)
  } catch (e) {
    console.error("waitlist: Kit request failed", (e as Error).message)
    return fail(502, "Couldn't add you right now. Try again in a minute.")
  }
  return NextResponse.json({ ok: true })
}
