import type { Metadata } from "next"

import { Confirm } from "./confirm"

export const metadata: Metadata = { title: "Confirm Canary Notes | Canary", robots: { index: false, follow: false } }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  return <Confirm e={one(q.e)} t={one(q.t)} s={one(q.s)} />
}
