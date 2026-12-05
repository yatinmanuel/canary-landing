import { createHmac, timingSafeEqual } from "node:crypto"

import { site } from "@/lib/site"

/* Waitlist and newsletter on Resend (server only).

   Joining the waitlist needs no confirmation: the person asked to hear when
   Canary opens, so they go straight into the Waitlist segment, subscribed.
   The newsletter (Canary Notes) is promotional, so it's double opt-in: ticking
   the box emails a signed confirm link, and confirming opts them into the
   Canary Notes topic. Nothing is stored on our side; links expire after a week.
   Each topic can be unsubscribed from on its own via Resend's preference page.

   Env: RESEND_API_KEY (a Full access key: it manages contacts, not just sends), RESEND_WAITLIST_SEGMENT_ID, RESEND_NOTES_TOPIC_ID,
   WAITLIST_SECRET (any long random string), optional EMAIL_FROM and EMAIL_ASSET_URL. One-time
   setup of the segment, topics and contact properties: scripts/resend-setup.mjs. */

const API = process.env.RESEND_API_URL ?? "https://api.resend.com" // overridable for local tests
const WEEK = 7 * 24 * 60 * 60 * 1000

// Where the email logo loads from: the brand files already live on the site. Separate from the
// site URL so local tests still show it.
const ASSETS = (process.env.EMAIL_ASSET_URL ?? "https://getcanary.co/media").replace(/\/$/, "")
export const FROM = process.env.EMAIL_FROM ?? `Canary <hello@mail.canarytelematics.com>`

export function config() {
  const key = process.env.RESEND_API_KEY
  const segment = process.env.RESEND_WAITLIST_SEGMENT_ID
  const notes = process.env.RESEND_NOTES_TOPIC_ID
  const secret = process.env.WAITLIST_SECRET
  return key && segment && notes && secret ? { key, segment, notes, secret } : null
}

export async function resend(key: string, method: string, path: string, body?: unknown) {
  const r = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!r.ok) throw new Error(`${method} ${path.split("/")[1]} ${r.status} ${(await r.text()).slice(0, 200)}`)
  return r.json().catch(() => ({}))
}

const b64 = (s: string) => Buffer.from(s).toString("base64url")
const sig = (secret: string, email: string, ts: number) =>
  createHmac("sha256", secret).update(`${email}\n${ts}`).digest("base64url")

export function confirmLink(secret: string, email: string) {
  const ts = Date.now()
  return `${site.url}/waitlist/confirm?e=${b64(email)}&t=${ts}&s=${sig(secret, email, ts)}`
}

/** The email the link was made for, or null if it's forged or older than a week. */
export function checkLink(secret: string, e: string, t: string, s: string) {
  const email = Buffer.from(e, "base64url").toString()
  const ts = Number(t)
  if (!email.includes("@") || !Number.isFinite(ts) || Date.now() - ts > WEEK || ts > Date.now() + 60_000) return null
  const want = Buffer.from(sig(secret, email, ts)), got = Buffer.from(s)
  return want.length === got.length && timingSafeEqual(want, got) ? email : null
}

/** The Canary Notes confirm email: plain, dark, client-safe, in the same look as the broadcasts. */
export function confirmEmail(link: string) {
  const font = `'Helvetica Neue',Helvetica,Arial,sans-serif`
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>Confirm Canary Notes</title></head>
<body style="margin:0;padding:0;background:#0c0a09;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#0c0a09;"><tr><td align="center" style="padding:40px 16px;">
<table role="presentation" width="520" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:520px;font-family:${font};">
<tr><td style="padding:0 0 40px;"><img src="${ASSETS}/canary-lockup-white.png" width="120" height="23" alt="Canary" style="display:block;border:0;width:120px;height:auto;"></td></tr>
<tr><td style="font-size:32px;line-height:36px;font-weight:500;letter-spacing:-0.02em;color:#fafaf9;">Confirm your subscription</td></tr>
<tr><td style="padding:16px 0 0;font-size:16px;line-height:25px;color:#a8a29e;">You're on the Canary waitlist. Click below to also get Canary Notes, our occasional newsletter. If you didn't ask for it, ignore this email and nothing happens.</td></tr>
<tr><td style="padding:28px 0 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td style="background:#ff0049;border-radius:999px;"><a href="${link}" style="display:inline-block;padding:14px 26px;font-family:${font};font-size:15px;font-weight:500;color:#ffffff;text-decoration:none;">Subscribe to Canary Notes</a></td></tr></table></td></tr>
<tr><td style="padding:24px 0 0;font-size:13px;line-height:20px;color:#a29b95;">The link works for 7 days.</td></tr>
<tr><td style="padding:48px 0 0;font-size:13px;line-height:20px;color:#a29b95;">${site.company} · <a href="mailto:${site.email}" style="color:#a8a29e;">${site.email}</a></td></tr>
</table></td></tr></table></body></html>`
  const text = `Confirm your subscription\n\nYou're on the Canary waitlist. Open this link to also get Canary Notes, our occasional newsletter:\n${link}\n\nIf you didn't ask for it, ignore this email. The link works for 7 days.\n\n${site.company} · ${site.email}`
  return { html, text }
}
