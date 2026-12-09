<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## graphify (this repo's code graph)

`graphify-out/` holds a knowledge graph of this repo's code, committed so a
fresh clone has it. It's code-only (built from the syntax tree, no LLM, a few
seconds), one graph per repo; specs live in the `docs` repo's own graph.

- Architecture or "what calls X" questions: read `graphify-out/GRAPH_REPORT.md`,
  or run `graphify query "<question>"` before grepping widely.
- After changing code, run `graphify update .` and commit `graphify-out/`
  with the change. Use `docs/venv/bin/graphify` if it isn't on your PATH.
