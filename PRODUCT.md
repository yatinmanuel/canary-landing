# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Anyone who hands their car to someone else and loses sight of how it's treated: exotic and luxury rental fleets, car-sharing hosts, company fleets and dealers (loaners, demo cars), and families with a new driver. They usually have, at most, a GPS tracker that shows location and speed. Their job: know how each car is being driven and treated while it's out, hear about abuse the moment it happens, and have a record they can rely on afterwards. Insurers are a secondary audience (facts in place of competing stories).

## Product Purpose
Canary reads the car's own signals (engine, gearbox, brakes, stability control) through a small in-car unit, the Core, recognises abuse such as launches, over-revving, track-style driving and power being cut, and tells the owner within seconds. The landing page (getcanary.co) exists to explain this and collect a waitlist (work email, organization, fleet size). Success: qualified waitlist signups and pilot conversations.

## Positioning
A GPS tracker shows where a car went; Canary shows what happened to it, from the car's own data rather than location alone.

## Operating Context
Pre-launch. The hardware and apps are in private preview; the iOS app and webapp exist and run on recorded drive data. The marketing site is a Next.js app on Vercel (getcanary.co); production apps live on canarytelematics.com. Analytics are cookieless (PostHog). Waitlist signups go to Kit.

## Capabilities and Constraints
- Confirmed claim: alerts reach the owner's phone within seconds.
- Not yet claimable as fact (show as coming, or leave out): records signed on the Core, specific supported makes and models, pricing.
- Never invent readings: data a car didn't send is shown as "Not reported".
- Detection is rule-based and explainable; any AI output is labelled a prediction and never acts on its own.
- The waitlist is a modal dialog opened from the page's calls to action, not an inline section.

## Brand Commitments
Name: Canary (company Canary Inc.). The lockup (bird mark plus "canary" wordmark) and the hatched wordmark footer signature are fixed. Voice: plain, direct, specific; no hype.

## Evidence on Hand
- Real iOS app screens from the simulator (mobile-ios "iOS screens" workflow, recorded BeamNG drive data).
- No customers, pilots, testimonials, logos, photos of the Core, or metrics may be shown; none exist that can be published. Example numbers must read as examples.

## Product Principles
1. The car's own data is the product; show it, don't describe it in adjectives.
2. Never overclaim: only confirmed facts read as fact.
3. Owners first: every section answers "what does this change for my car?"
4. Trust is earned through specifics, not badges.
