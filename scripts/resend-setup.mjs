// One-time Resend setup: the contact properties the signup form fills in (details and the consent record),
// the "Waitlist" segment everyone who signs up joins, and two topics people can
// unsubscribe from separately: "Canary updates" (everyone on the waitlist, unless
// they opt out) and "Canary Newsletter" (only people who confirmed it). Topics
// made under their old names ("Waitlist updates", "Canary Notes") are renamed.
//   RESEND_API_KEY=re_... node scripts/resend-setup.mjs
// Prints the ids for the site's env and canary-promo's .env. Safe to re-run.
const key = process.env.RESEND_API_KEY
if (!key) { console.error("Set RESEND_API_KEY first."); process.exit(1) }
// Resend allows about 10 requests a second, so space calls out and retry once on 429.
const api = async (method, path, body, retry = true) => {
  await new Promise((ok) => setTimeout(ok, 150))
  const r = await fetch("https://api.resend.com" + path, { method, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body) })
  if (r.status === 429 && retry) { await new Promise((ok) => setTimeout(ok, 1100)); return api(method, path, body, false) }
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) }
}
const who = await api("GET", "/segments")
if (who.status === 401 || who.status === 403) {
  console.error(`Resend refused the key (${who.json.message ?? who.status}). Use a Full access key: the site creates contacts, not just emails.`)
  process.exit(1)
}
for (const [k, fallback] of [["organization", "your fleet"], ["fleet_size", "Not given"], ["consent_version", "none"], ["consent_at", "none"], ["newsletter_confirmed_at", "none"], ["vehicle_types", "Not given"], ["fleet_use", "Not given"], ["interests", "Not given"], ["fleet_notes", ""]]) {
  const r = await api("POST", "/contact-properties", { key: k, type: "string", fallback_value: fallback })
  console.log(`property ${k}:`, r.ok ? "created" : `${r.status} ${r.json.message ?? ""} (fine if it already exists)`)
}
const list = await api("GET", "/segments")
let seg = (list.json.data ?? []).find((s) => s.name === "Waitlist")
if (!seg) { const r = await api("POST", "/segments", { name: "Waitlist" }); if (!r.ok) { console.error("segment:", r.status, r.json); process.exit(1) } seg = r.json }
const topics = (await api("GET", "/topics?limit=100")).json.data ?? []
const topic = async (name, default_subscription, description, old) => {
  const found = topics.find((t) => t.name === name || t.name === old)
  if (found) {
    if (found.name !== name || found.description !== description) {
      const r = await api("PATCH", `/topics/${found.id}`, { name, description })
      console.log(`topic ${found.name} -> ${name}:`, r.ok ? "updated" : `${r.status} ${r.json.message ?? ""}`)
    }
    return found.id
  }
  const r = await api("POST", "/topics", { name, default_subscription, description, visibility: "public" })
  if (!r.ok) { console.error(`topic ${name}:`, r.status, r.json); process.exit(1) }
  return r.json.id
}
const updates = await topic("Canary updates", "opt_in", "Early access, Canary updates and the odd question about your fleet.", "Waitlist updates")
const notes = await topic("Canary Newsletter", "opt_out", "Our occasional newsletter.", "Canary Notes")
console.log(`\nSite env:\nRESEND_WAITLIST_SEGMENT_ID=${seg.id}\nRESEND_NOTES_TOPIC_ID=${notes}`)
console.log(`\ncanary-promo .env:\nRESEND_SEGMENT_ID=${seg.id}\nRESEND_WAITLIST_TOPIC_ID=${updates}\nRESEND_NOTES_TOPIC_ID=${notes}`)
