"use client"

import { useSyncExternalStore } from "react"

// Phones get the sheet. Read on the client only; the server renders the dialog.
const PHONE = "(max-width: 639px)"
export const usePhone = () => useSyncExternalStore(
  (cb) => { const m = window.matchMedia(PHONE); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb) },
  () => window.matchMedia(PHONE).matches,
  () => false,
)
