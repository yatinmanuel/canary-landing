import { createHmac, timingSafeEqual } from "node:crypto"

import { site } from "@/lib/site"

/* Waitlist and newsletter on Resend (server only).

   Joining the waitlist needs no confirmation. The form says what it covers:
   emails about early access and Canary updates, and questions about their fleet.
   So they go straight into the Waitlist segment, subscribed.
   The Canary Newsletter is promotional, so it's double opt-in: ticking the box
   emails a signed confirm link, and confirming opts them into the newsletter
   topic. Nothing is stored on our side; links expire after a week.
   Each topic can be unsubscribed from on its own via Resend's preference page.

   Consent record: every signup stores which version of the form's consent line
   and Terms they agreed to (consent_version) and when (consent_at); confirming
   the newsletter stores newsletter_confirmed_at. Bump CONSENT_VERSION whenever
   the consent line in components/waitlist/waitlist.tsx or the Terms change.

   Someone who unsubscribed from everything isn't silently re-subscribed by
   signing up again (anyone can type anyone's address): they get a signed link
   to confirm they want back in, and only that puts them back on the list.

   Env: RESEND_API_KEY (a Full access key: it manages contacts, not just sends), RESEND_WAITLIST_SEGMENT_ID, RESEND_NOTES_TOPIC_ID,
   WAITLIST_SECRET (any long random string), optional LANDING_MAIL_URL + LANDING_MAIL_TOKEN (Canary backend
   sends the published templates; lib/managed-mail.ts), optional EMAIL_FROM, EMAIL_ASSET_URL and
   EMAIL_POSTAL_ADDRESS (shown in the footer; required by CAN-SPAM in marketing email). One-time
   setup of the segment, topics and contact properties: scripts/resend-setup.mjs. */

const API = process.env.RESEND_API_URL ?? "https://api.resend.com" // overridable for local tests
const WEEK = 7 * 24 * 60 * 60 * 1000

// Where the email logo loads from: the brand files already live on the site. Separate from the
// site URL so local tests still show it.
const ASSETS = (process.env.EMAIL_ASSET_URL ?? "https://getcanary.co/media").replace(/\/$/, "")
export const FROM = process.env.EMAIL_FROM ?? `Canary <no-reply@mail.canarytelematics.com>`  // no reply-to: replies aren't received
const ADDRESS = process.env.EMAIL_POSTAL_ADDRESS?.trim() ?? ""

/** Version of the consent line and Terms a signup agrees to. Bump when either changes. */
export const CONSENT_VERSION = "2026-12-06.2" // .2: consent became a required checkbox
export const consentRecord = (at = new Date()) => ({ consent_version: CONSENT_VERSION, consent_at: at.toISOString() })

export function config() {
  const key = process.env.RESEND_API_KEY
  const segment = process.env.RESEND_WAITLIST_SEGMENT_ID
  const notes = process.env.RESEND_NOTES_TOPIC_ID
  const secret = process.env.WAITLIST_SECRET
  return key && segment && notes && secret ? { key, segment, notes, secret } : null
}

export class ResendError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

export async function resend(key: string, method: string, path: string, body?: unknown) {
  const r = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  if (!r.ok) throw new ResendError(r.status, `${method} ${path.split("/")[1]} ${r.status} ${(await r.text()).slice(0, 200)}`)
  return r.json().catch(() => ({}))
}

/** What a signed token is for: n = confirm the newsletter, w = rejoin the waitlist, wn = both
    (all three are emailed links); d = save the optional answers right after signing up;
    u = leave the waitlist (the footer link in every email to someone on it). */
export type Purpose = "n" | "w" | "wn" | "d" | "u"
const PURPOSES: readonly string[] = ["n", "w", "wn", "d", "u"]

const b64 = (s: string) => Buffer.from(s).toString("base64url")
const sig = (secret: string, p: Purpose, email: string, ts: number) =>
  createHmac("sha256", secret).update(`${p}\n${email}\n${ts}`).digest("base64url")

export function confirmLink(secret: string, email: string, p: Purpose) {
  const ts = Date.now()
  return `${site.url}/waitlist/confirm?p=${p}&e=${b64(email)}&t=${ts}&s=${sig(secret, p, email, ts)}`
}

/** The "Leave the waitlist" link. It never expires (an opt-out must keep working long after the
 *  email is sent), and all it can do is take that one address off the list. */
export function leaveLink(secret: string, email: string) {
  const ts = Date.now()
  return `${site.url}/?leave&e=${b64(email)}&t=${ts}&s=${sig(secret, "u", email, ts)}` // opens the leave dialog on the home page
}

/** A token for the optional-questions step, returned to the browser that just signed up. */
export function detailsToken(secret: string, email: string) {
  const ts = Date.now()
  return { e: b64(email), t: String(ts), s: sig(secret, "d", email, ts) }
}

/** The email and purpose the link was made for, or null if it's forged or older than a week
 *  (leave links excepted). */
export function checkLink(secret: string, p: string, e: string, t: string, s: string) {
  if (!PURPOSES.includes(p)) return null
  const email = Buffer.from(e, "base64url").toString()
  const ts = Number(t)
  if (!email.includes("@") || !Number.isFinite(ts) || (p !== "u" && Date.now() - ts > WEEK) || ts > Date.now() + 60_000) return null
  const want = Buffer.from(sig(secret, p as Purpose, email, ts)), got = Buffer.from(s)
  return want.length === got.length && timingSafeEqual(want, got) ? { email, purpose: p as Purpose } : null
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")

/** One dark, client-safe email, styled like the site's waitlist dialog: the logo, then a card with a
 *  small label, the title, one 8px-cornered action and a fallback link, and a tinted
 *  bottom bar; under it the same one-row footer as the site. Colours are also set as bgcolor for Outlook. */
function shell(o: { label: string; title: string; preview: string; body: string; button?: string; link?: string; textBody: string; ignore: string; leave?: string }) {
  const font = `'Neue Haas','Helvetica Neue',Helvetica,Arial,sans-serif`
  const c = { bg: "#0c0a09", panel: "#151311", bar: "#181614", line: "#26221f", ink: "#fafaf9", body: "#a8a29e", soft: "#d6d3d1", faint: "#8a837d", pink: "#ff0049" }
  const pad = "padding-left:48px;padding-right:48px;"
  const address = ADDRESS ? `<br>${esc(ADDRESS)}` : ""
  const year = new Date().getFullYear()
  const expiry = o.link ? " The link expires in 7 days." : ""
  const footLink = `color:${c.body};text-decoration:none;`
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${o.title}</title>
<style>
@font-face{font-family:'Neue Haas';font-weight:400;src:url('${site.url}/fonts/NeueHaasDisplayRoman.woff2') format('woff2')}
@font-face{font-family:'Neue Haas';font-weight:500;src:url('${site.url}/fonts/NeueHaasDisplayMedium.woff2') format('woff2')}
:root{color-scheme:dark;supported-color-schemes:dark}
@media (max-width:600px){.pad{padding-left:28px!important;padding-right:28px!important}.h1{font-size:26px!important;line-height:32px!important}}
</style></head>
<body style="margin:0;padding:0;background:${c.bg};" bgcolor="${c.bg}">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${o.preview}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${c.bg}" style="background:${c.bg};"><tr><td align="center" style="padding:64px 16px 56px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:560px;font-family:${font};">
<tr><td style="padding:0 4px 40px;"><a href="${site.url}" style="text-decoration:none;"><img src="${ASSETS}/canary-lockup-white.png" width="104" height="20" alt="Canary" style="display:block;border:0;width:104px;height:auto;"></a></td></tr>
<tr><td bgcolor="${c.panel}" style="background:${c.panel};border:1px solid ${c.line};border-radius:16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
<tr><td class="pad" style="${pad}padding-top:48px;font-size:13px;line-height:18px;color:${c.faint};">${o.label}</td></tr>
<tr><td class="pad" style="${pad}padding-top:12px;"><div class="h1" style="font-size:26px;line-height:32px;font-weight:500;letter-spacing:-0.02em;color:${c.ink};">${o.title}</div></td></tr>
<tr><td class="pad" style="${pad}padding-top:16px;font-size:16px;line-height:27px;color:${c.body};">${o.body}</td></tr>
${o.link ? `<tr><td class="pad" style="${pad}padding-top:36px;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td bgcolor="${c.pink}" style="background:${c.pink};border-radius:8px;"><a href="${o.link}" style="display:inline-block;padding:12px 20px;font-family:${font};font-size:15px;line-height:20px;font-weight:500;color:#ffffff;text-decoration:none;">${o.button}</a></td></tr></table></td></tr>
<tr><td class="pad" style="${pad}padding-top:32px;font-size:13px;line-height:21px;color:${c.faint};">Button not working? Paste this link into your browser:<br><a href="${o.link}" style="color:${c.soft};text-decoration:none;word-break:break-all;">${o.link}</a></td></tr>` : ""}
<tr><td style="padding-top:48px;"></td></tr>
<tr><td class="pad" bgcolor="${c.bar}" style="${pad}padding-top:24px;padding-bottom:24px;background:${c.bar};border-top:1px solid ${c.line};border-radius:0 0 16px 16px;font-size:13px;line-height:20px;color:${c.faint};">${o.ignore}${expiry}</td></tr>
</table></td></tr>
<tr><td style="padding:40px 4px 0;font-size:13px;line-height:21px;color:${c.faint};">
<p style="margin:0;"><a href="mailto:${site.email}" style="${footLink}">${site.email}</a>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<a href="${site.url}/privacy" style="${footLink}">Privacy</a>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<a href="${site.url}/terms" style="${footLink}">Terms</a>${o.leave ? `&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;<a href="${o.leave}" style="${footLink}">Leave the waitlist</a>` : ""}</p>
<div style="height:1px;line-height:1px;font-size:0;background:${c.line};margin:20px 0;">&nbsp;</div>
<p style="margin:0;">Copyright &copy; ${year} ${esc(site.company)} All rights reserved.${address}</p></td></tr>
</table></td></tr></table></body></html>`
  const text = `${o.label}\n${o.title}\n\n${o.textBody}${o.link ? `\n${o.link}` : ""}\n\n${o.ignore}${expiry}\n\n${site.email}\nPrivacy: ${site.url}/privacy\nTerms: ${site.url}/terms${o.leave ? `\nLeave the waitlist: ${o.leave}` : ""}\n\n${[`Copyright © ${year} ${site.company} All rights reserved.`, ADDRESS].filter(Boolean).join("\n")}`
  return { html, text }
}

/** Sent once to a new signup who didn't ask for the newsletter (that confirm email covers them).
 *  Transactional: it only confirms what they just did, so it carries no button. */
export const welcomeEmail = (organization: string, leave: string) =>
  shell({
    label: "Canary waitlist", title: "You're on the waitlist", preview: "Thanks for joining the Canary waitlist.",
    body: `Thanks for joining${organization ? `, ${esc(organization)}` : ""}. We're bringing on a small number of fleets first, and we'll email you as Canary opens up, with updates along the way.`,
    textBody: `Thanks for joining${organization ? `, ${organization}` : ""}. We're bringing on a small number of fleets first, and we'll email you as Canary opens up, with updates along the way.`,
    ignore: "Didn't sign up? Use the Leave the waitlist link below and we'll take you off the list.",
    leave,
  })

/** The Canary Newsletter confirm email, for someone already on the waitlist. */
export const confirmEmail = (link: string, leave: string) =>
  shell({
    label: "Canary Newsletter", title: "Confirm your subscription", preview: "One click to get the Canary Newsletter.", link, button: "Confirm subscription",
    body: "You're on the Canary waitlist. Confirm below and we'll also send you the Canary Newsletter, our occasional email about what Canary is building.",
    textBody: "You're on the Canary waitlist. Open this link to also get the Canary Newsletter, our occasional email about what Canary is building:",
    ignore: "Didn't ask for this? Ignore this email and nothing changes.",
    leave,
  })

/** For someone who unsubscribed before and signed up again: confirm they want back in. */
export const rejoinEmail = (link: string, newsletter: boolean) =>
  shell({
    label: "Canary waitlist", title: "Rejoin the Canary waitlist", preview: "Confirm it was you who signed up again.", link, button: "Rejoin the waitlist",
    body: `You unsubscribed from Canary emails before, so we're checking it was you who signed up again. Confirm below to rejoin the waitlist${newsletter ? " and get the Canary Newsletter" : ""}.`,
    textBody: `You unsubscribed from Canary emails before, so we're checking it was you who signed up again. Open this link to rejoin the waitlist${newsletter ? " and get the Canary Newsletter" : ""}:`,
    ignore: "Wasn't you? Ignore this email and you'll stay unsubscribed.",
  })
