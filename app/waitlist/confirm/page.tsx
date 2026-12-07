import type { Metadata } from "next"

import { Confirm } from "./confirm"

export const metadata: Metadata = { title: "Confirm | Canary", robots: { index: false, follow: false } }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  return <Confirm p={one(q.p)} e={one(q.e)} t={one(q.t)} s={one(q.s)} />
}
