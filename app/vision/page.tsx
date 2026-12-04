import type { Metadata } from "next";

import { Vision } from "@/components/basic/vision";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
  title: "Our vision",
  description: "Why we're building Canary: the car already knows how it's being treated. Canary keeps that record for the owner.",
  path: "/vision",
});

export default function VisionPage() {
  return <Vision />;
}
