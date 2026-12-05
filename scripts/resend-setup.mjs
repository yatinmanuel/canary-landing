// One-time Resend setup: the two contact properties the signup form fills in,
// the "Waitlist" segment everyone who signs up joins, and two topics people can
// unsubscribe from separately: "Waitlist updates" (everyone, unless they opt
// out) and "Canary Notes" (only people who confirmed the newsletter).
//   RESEND_API_KEY=re_... node scripts/resend-setup.mjs
// Prints the ids for the site's env and canary-promo's .env. Safe to re-run.
const key = process.env.RESEND_API_KEY
if (!key) { console.error("Set RESEND_API_KEY first."); process.exit(1) }
const api = async (method, path, body) => {
  const r = await fetch("https://api.resend.com" + path, { method, headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: body && JSON.stringify(body) })
  return { ok: r.ok, status: r.status, json: await r.json().catch(() => ({})) }
}
const who = await api("GET", "/segments")
if (who.status === 401 || who.status === 403) {
  console.error(`Resend refused the key (${who.json.message ?? who.status}). Use a Full access key: the site creates contacts, not just emails.`)
  process.exit(1)
}
for (const [k, fallback] of [["organization", "your fleet"], ["fleet_size", "Not given"]]) {
  const r = await api("POST", "/contact-properties", { key: k, type: "string", fallback_value: fallback })
  console.log(`property ${k}:`, r.ok ? "created" : `${r.status} ${r.json.message ?? ""} (fine if it already exists)`)
}
const list = await api("GET", "/segments")
let seg = (list.json.data ?? []).find((s) => s.name === "Waitlist")
if (!seg) { const r = await api("POST", "/segments", { name: "Waitlist" }); if (!r.ok) { console.error("segment:", r.status, r.json); process.exit(1) } seg = r.json }
const topics = (await api("GET", "/topics?limit=100")).json.data ?? []
const topic = async (name, default_subscription, description) => {
  const found = topics.find((t) => t.name === name)
  if (found) return found.id
  const r = await api("POST", "/topics", { name, default_subscription, description, visibility: "public" })
  if (!r.ok) { console.error(`topic ${name}:`, r.status, r.json); process.exit(1) }
  return r.json.id
}
const updates = await topic("Waitlist updates", "opt_in", "News about your place on the Canary waitlist and when Canary opens.")
const notes = await topic("Canary Notes", "opt_out", "Our occasional newsletter.")
console.log(`\nSite env:\nRESEND_WAITLIST_SEGMENT_ID=${seg.id}\nRESEND_NOTES_TOPIC_ID=${notes}`)
console.log(`\ncanary-promo .env:\nRESEND_SEGMENT_ID=${seg.id}\nRESEND_WAITLIST_TOPIC_ID=${updates}\nRESEND_NOTES_TOPIC_ID=${notes}`)
