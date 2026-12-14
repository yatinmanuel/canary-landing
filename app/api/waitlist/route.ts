import { NextResponse, type NextRequest } from "next/server"

import { sendManaged, type ManagedKey } from "@/lib/managed-mail"
import { FROM, ResendError, config, confirmEmail, confirmLink, consentRecord, detailsToken, leaveLink, rejoinEmail, resend, welcomeEmail } from "@/lib/waitlist"

/* Waitlist signups → Resend (see lib/waitlist.ts). The key never reaches the
   browser. Joining the waitlist takes effect at once; the optional Canary Newsletter
   box sends a confirm link, and a failure there never fails the signup. Someone
   who unsubscribed from everything gets a confirm link instead of being
   re-subscribed. Every signup stores a consent record. */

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
  if (!SIZES.includes(fleetSize as (typeof SIZES)[number])) return fail(400, "Pick how many cars are in your fleet.")
  if (b.agree !== true) return fail(400, "Tick the box to agree to the Terms and Privacy Policy.")

  const properties = { organization, fleet_size: fleetSize, ...consentRecord() }
  const who = encodeURIComponent(email)
  // Canary's backend sends the published template (lib/managed-mail.ts); this site's own copy through Resend is the fallback.
  const send = async (subject: string, kind: string, mail: { html: string; text: string }, managed: { key: ManagedKey; values: Record<string, string> }) => {
    if (await sendManaged(managed.key, email, managed.values)) return
    await resend(cfg.key, "POST", "/emails", { from: FROM, to: [email], subject, ...mail, tags: [{ name: "kind", value: kind }] })
  }

  let created = false // a brand-new contact, as opposed to someone already on the list
  try {
    let existing: { unsubscribed?: boolean } | null = null
    try { existing = await resend(cfg.key, "GET", `/contacts/${who}`) } catch (e) {
      if (!(e instanceof ResendError && e.status === 404)) throw e
    }
    if (existing?.unsubscribed) {
      // They unsubscribed before. Only a click on the emailed link brings them back.
      try {
        const purpose = b.newsletter === true ? "wn" : "w"
        const link = confirmLink(cfg.secret, email, purpose)
        await send("Confirm you want to rejoin the Canary waitlist", "waitlist_rejoin", rejoinEmail(link, purpose === "wn"),
          { key: "landing.waitlist_rejoin", values: { confirm_link: link, newsletter: purpose === "wn" ? "yes" : "" } })
        return NextResponse.json({ ok: true, rejoin: "sent" })
      } catch (e) {
        console.error("waitlist: rejoin email failed", (e as Error).message)
        return NextResponse.json({ ok: true, rejoin: "failed" })
      }
    }
    if (existing) {
      // Already subscribed: signing up again updates their details and consent record.
      await resend(cfg.key, "PATCH", `/contacts/${who}`, { properties })
      await resend(cfg.key, "POST", `/contacts/${who}/segments/${encodeURIComponent(cfg.segment)}`).catch(() => {}) // already in it
    } else {
      await resend(cfg.key, "POST", "/contacts", { email, unsubscribed: false, properties, segments: [{ id: cfg.segment }] })
      created = true
    }
  } catch (e) {
    console.error("waitlist: Resend request failed", (e as Error).message)
    return fail(502, "Couldn't add you right now. Try again in a minute.")
  }

  let newsletter: "no" | "sent" | "failed" = "no"
  if (b.newsletter === true) {
    try {
      const link = confirmLink(cfg.secret, email, "n"), leave = leaveLink(cfg.secret, email)
      await send("Confirm your Canary Newsletter subscription", "newsletter_confirm", confirmEmail(link, leave),
        { key: "landing.newsletter_confirm", values: { confirm_link: link, leave_link: leave } })
      newsletter = "sent"
    } catch (e) {
      // Most likely the free plan's 100-a-day cap. The waitlist signup above still stands.
      console.error("waitlist: Newsletter confirm email failed", (e as Error).message)
      newsletter = "failed"
    }
  }
  // New signups who didn't ask for the newsletter get a one-time "you're on the waitlist" email
  // (the newsletter confirm already says so). Updating your details again sends nothing.
  if (created && b.newsletter !== true) {
    const leave = leaveLink(cfg.secret, email)
    await send("You're on the Canary waitlist", "waitlist_welcome", welcomeEmail(organization, leave),
      { key: "landing.waitlist_welcome", values: { organization, leave_link: leave } })
      .catch((e) => console.error("waitlist: welcome email failed", (e as Error).message)) // the signup still stands
  }
  return NextResponse.json({ ok: true, newsletter, details: detailsToken(cfg.secret, email) })
}
