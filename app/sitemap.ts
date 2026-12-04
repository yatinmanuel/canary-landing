import type { MetadataRoute } from "next";

import { site } from "@/lib/site";

/* Every public page, with the date its content last changed (bump it when a page's copy or
   sections change). The home page also lists its share image and the event clips, so search
   engines can index them as part of the page. */

const abs = (path: string) => `${site.url}${path === "/" ? "" : path}`;

const CLIPS: { kind: string; title: string; rule: string }[] = [
  { kind: "launch", title: "Launch-control start", rule: "A launch-control start: brake held, accelerator floored, then the brake released from a standstill." },
  { kind: "hard_brake", title: "Hard braking", rule: "Hard braking: speed, brake pedal and deceleration together, and whether the wheels lock." },
  { kind: "hard_corner", title: "Hard cornering", rule: "Hard cornering: sideways force, rotation rate, speed and steering angle." },
  { kind: "traction_loss", title: "Slide", rule: "A slide: the car's heading and its direction of travel disagree." },
  { kind: "burnout", title: "Burnout", rule: "A burnout: the driven wheels spin far faster than the car is moving." },
  { kind: "donut", title: "Donuts", rule: "Donuts: the car spins on the spot at low speed under throttle and full lock." },
  { kind: "impact", title: "Impact", rule: "An impact: a jolt on the accelerometer, and vehicle speed and GPS speed suddenly apart." },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: abs("/"),
      lastModified: "2026-12-04",
      changeFrequency: "weekly",
      priority: 1,
      images: [abs("/og.jpg"), abs("/hero-road.jpg")],
      videos: CLIPS.map((c) => ({
        title: `${c.title}, as Canary sees it`,
        description: `${c.rule} Rendered from a physics simulation of the car.`,
        thumbnail_loc: abs(`/events/${c.kind}-still.jpg`),
        content_loc: abs(`/events/${c.kind}.mp4`),
      })),
    },
    { url: abs("/vision"), lastModified: "2026-11-29", changeFrequency: "monthly", priority: 0.7 },
    { url: abs("/privacy"), lastModified: "2026-11-19", changeFrequency: "yearly", priority: 0.3 },
    { url: abs("/terms"), lastModified: "2026-10-23", changeFrequency: "yearly", priority: 0.3 },
  ];
}
