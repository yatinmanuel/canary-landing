// Run: npx tsx --test lib/managed-mail.test.ts
import { test } from "node:test"
import assert from "node:assert/strict"

import { managedConfig, sendManaged } from "./managed-mail"

const env = { LANDING_MAIL_URL: "https://api.example.test/", LANDING_MAIL_TOKEN: "secret-token" }

test("off without both settings", async () => {
  assert.equal(managedConfig({}), null)
  assert.equal(managedConfig({ LANDING_MAIL_URL: "https://x" }), null)
  assert.equal(await sendManaged("landing.waitlist_welcome", "a@b.co", {}, { env: {}, fetch: () => { throw new Error("no call") } }), false)
})

test("posts the key, address and variables with the token", async () => {
  let seen: { url: string; init: RequestInit } | null = null
  const ok = await sendManaged("landing.waitlist_welcome", "a@b.co", { organization: "Acme", leave_link: "https://getcanary.co/?leave" }, {
    env, fetch: (async (url: string, init: RequestInit) => { seen = { url, init }; return new Response("{}", { status: 202 }) }) as typeof fetch,
  })
  assert.equal(ok, true)
  assert.equal(seen!.url, "https://api.example.test/internal/landing-mail")
  assert.equal((seen!.init.headers as Record<string, string>).Authorization, "Bearer secret-token")
  assert.deepEqual(JSON.parse(String(seen!.init.body)), { key: "landing.waitlist_welcome", to: "a@b.co", values: { organization: "Acme", leave_link: "https://getcanary.co/?leave" } })
})

test("falls back on refusal or network error", async () => {
  assert.equal(await sendManaged("landing.waitlist_rejoin", "a@b.co", {}, { env, fetch: (async () => new Response("", { status: 401 })) as typeof fetch }), false)
  assert.equal(await sendManaged("landing.waitlist_rejoin", "a@b.co", {}, { env, fetch: (async () => { throw new Error("down") }) as typeof fetch }), false)
})
