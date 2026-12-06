import { preload } from "react-dom";

import { BasicHero } from "@/components/basic/hero";
import { Replay } from "@/components/sections/replay";
import { Closing, Events, Faq, WhoItsFor } from "@/components/sections/story";
import { HowItWorks } from "@/components/sections/how";
import { WhatItIs } from "@/components/sections/what";

/* Backgrounds alternate (plain, alt …) so each section reads as its own
   band without dividers. */
export default function Home() {
  // The 3D car (How it works) starts downloading with the page, at low
  // priority so the hero photo and fonts go first; lib/car-model.ts's fetch
  // then reuses this response, so the car is ready before anyone scrolls to it.
  preload("/models/car.glb", { as: "fetch", crossOrigin: "anonymous", fetchPriority: "low" });
  return (
    <>
      <BasicHero />
      <WhatItIs />
      <WhoItsFor />
      <Events />
      <HowItWorks />
      <Replay />
      <Faq />
      <Closing />
    </>
  );
}
