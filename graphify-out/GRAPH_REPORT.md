# Graph Report - canary-landing-email-templates  (2026-12-14)

## Corpus Check
- 51 files · ~69,592 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 255 nodes · 397 edges · 20 communities (15 shown, 5 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `51b8e71b`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- waitlist.ts
- compilerOptions
- waitlist.tsx
- hero.tsx
- devDependencies
- site.ts
- dependencies
- components.json
- header.tsx
- route.ts
- Canary — marketing site
- resend-setup.mjs
- AGENTS.md
- next.config.ts
- next-env.d.ts
- postcss.config.mjs
- README.md

## God Nodes (most connected - your core abstractions)
1. `compilerOptions` - 16 edges
2. `cn()` - 14 edges
3. `POST()` - 12 edges
4. `site` - 11 edges
5. `config()` - 9 edges
6. `resend()` - 9 edges
7. `checkLink()` - 9 edges
8. `POST()` - 6 edges
9. `POST()` - 6 edges
10. `tailwind` - 6 edges

## Surprising Connections (you probably didn't know these)
- `POST()` --calls--> `checkLink()`  [EXTRACTED]
  app/api/waitlist/details/route.ts → lib/waitlist.ts
- `POST()` --calls--> `config()`  [EXTRACTED]
  app/api/waitlist/details/route.ts → lib/waitlist.ts
- `POST()` --calls--> `resend()`  [EXTRACTED]
  app/api/waitlist/details/route.ts → lib/waitlist.ts
- `SheetTitle()` --calls--> `cn()`  [EXTRACTED]
  components/ui/sheet.tsx → lib/utils.ts
- `SheetDescription()` --calls--> `cn()`  [EXTRACTED]
  components/ui/sheet.tsx → lib/utils.ts

## Import Cycles
- None detected.

## Communities (20 total, 5 thin omitted)

### Community 0 - "waitlist.ts"
Cohesion: 0.14
Nodes (30): fail(), POST(), fail(), POST(), fail(), hits, POST(), SIZES (+22 more)

### Community 1 - "compilerOptions"
Cohesion: 0.07
Nodes (29): ./*, dom, dom.iterable, esnext, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules (+21 more)

### Community 2 - "waitlist.tsx"
Cohesion: 0.17
Nodes (19): metadata, viewport, Analytics(), track(), ThemeProvider(), DialogContent(), DialogDescription(), DialogTitle() (+11 more)

### Community 3 - "hero.tsx"
Cohesion: 0.11
Nodes (14): Confirm(), metadata, one(), Page(), Brand, brands, BrandStrip(), ContactLink() (+6 more)

### Community 4 - "devDependencies"
Cohesion: 0.08
Nodes (25): eslint, eslint-config-next, devDependencies, eslint, eslint-config-next, postcss, tailwindcss, @types/node (+17 more)

### Community 5 - "site.ts"
Cohesion: 0.13
Nodes (10): metadata, sections, routes, metadata, sections, LegalPage(), LegalSection, ogImage (+2 more)

### Community 6 - "dependencies"
Cohesion: 0.11
Nodes (19): @ibm/plex-mono, lucide-react, next, next-themes, dependencies, @ibm/plex-mono, lucide-react, next (+11 more)

### Community 7 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 8 - "header.tsx"
Cohesion: 0.18
Nodes (4): CanaryWordmarkText(), links, Signature(), Canary()

### Community 9 - "route.ts"
Cohesion: 0.43
Nodes (6): fail(), pick(), POST(), INTERESTS, USES, VEHICLES

### Community 10 - "Canary — marketing site"
Cohesion: 0.50
Nodes (3): Canary — marketing site, Develop, Pages

### Community 11 - "resend-setup.mjs"
Cohesion: 0.67
Nodes (3): api(), seg, topic()

## Knowledge Gaps
- **91 isolated node(s):** `SIZES`, `hits`, `metadata`, `viewport`, `metadata` (+86 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `site` connect `site.ts` to `header.tsx`, `waitlist.ts`, `waitlist.tsx`, `hero.tsx`?**
  _High betweenness centrality (0.065) - this node is a cross-community bridge._
- **Why does `dependencies` connect `dependencies` to `devDependencies`?**
  _High betweenness centrality (0.019) - this node is a cross-community bridge._
- **What connects `SIZES`, `hits`, `metadata` to the rest of the system?**
  _91 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `waitlist.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.13663663663663664 - nodes in this community are weakly interconnected._
- **Should `compilerOptions` be split into smaller, more focused modules?**
  _Cohesion score 0.06666666666666667 - nodes in this community are weakly interconnected._
- **Should `hero.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.1076923076923077 - nodes in this community are weakly interconnected._
- **Should `devDependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.07692307692307693 - nodes in this community are weakly interconnected._