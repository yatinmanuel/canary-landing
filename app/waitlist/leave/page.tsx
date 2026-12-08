import { redirect } from "next/navigation"

/* Older "Leave the waitlist" links pointed here; the dialog now lives on the home page. */
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""
  redirect(`/?leave&e=${encodeURIComponent(one(q.e))}&t=${encodeURIComponent(one(q.t))}&s=${encodeURIComponent(one(q.s))}`)
}
