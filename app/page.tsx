import { BasicHero } from "@/components/basic/hero";
import { Replay } from "@/components/sections/replay";
import { Closing, Events, Faq, WhoItsFor } from "@/components/sections/story";
import { HowItWorks } from "@/components/sections/how";

/* Backgrounds alternate (plain, alt …) so each section reads as its own
   band without dividers. */
export default function Home() {
  return (
    <>
      <BasicHero />
      <Replay />
      <HowItWorks />
      <Events />
      <WhoItsFor />
      <Faq />
      <Closing />
    </>
  );
}
