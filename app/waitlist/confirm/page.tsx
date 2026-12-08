import type { Metadata } from "next"

import { Confirm } from "./confirm"

export const metadata: Metadata = { title: "Confirm | Canary", robots: { index: false, follow: false } }

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams
  // Most of the screen, content centred, with the top of the footer just peeking in.
  return <div className="flex min-h-[calc(100svh-10rem)] flex-col justify-center"><Confirm p={one(q.p)} e={one(q.e)} t={one(q.t)} s={one(q.s)} /></div>
}
