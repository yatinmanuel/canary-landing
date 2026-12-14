/* Waitlist emails from Canary's managed templates (canary-platform, docs
   CHANGELOG 2026-12-13 "Email templates"). Internal users edit and publish
   these emails in the staff console; this site never sees the console or the
   admin API. It asks Canary's backend, server to server, to send one of the
   landing.* emails with a shared secret (LANDING_MAIL_TOKEN, a Vercel env
   var, never in this public repo). The backend renders the published version
   and sends it.

   If LANDING_MAIL_URL or the token isn't set, or the backend doesn't take the
   email, the caller sends its built-in copy through Resend as before, so a
   backend outage never loses a signup email. Only the key, the address and
   that email's variables are sent. */

export type ManagedKey = "landing.waitlist_welcome" | "landing.newsletter_confirm" | "landing.waitlist_rejoin"

export function managedConfig(env: Record<string, string | undefined> = process.env) {
  const url = env.LANDING_MAIL_URL?.trim().replace(/\/$/, "")
  const token = env.LANDING_MAIL_TOKEN?.trim()
  return url && token ? { url, token } : null
}

/** True when Canary's backend queued the email; false means "send your own copy". Never throws. */
export async function sendManaged(key: ManagedKey, to: string, values: Record<string, string>, opts: { env?: Record<string, string | undefined>; fetch?: typeof fetch } = {}): Promise<boolean> {
  const cfg = managedConfig(opts.env)
  if (!cfg) return false
  try {
    const r = await (opts.fetch ?? fetch)(`${cfg.url}/internal/landing-mail`, {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ key, to, values }),
      signal: AbortSignal.timeout(5000),
    })
    if (r.status === 202) return true
    console.error(`waitlist: managed email ${key} refused (${r.status}); sending the built-in copy`)
  } catch (e) {
    console.error(`waitlist: managed email ${key} failed (${(e as Error).message}); sending the built-in copy`)
  }
  return false
}
