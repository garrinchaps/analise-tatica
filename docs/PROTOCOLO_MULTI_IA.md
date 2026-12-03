# Multi-AI review protocol — Campo Aberto / TIL products

Material design, data, infrastructure, licensing and deployment changes should be reviewed by at least two independent AI systems before approval, whenever authenticated access is actually available.

## Rules

- Give reviewers the same scope, files, constraints and acceptance tests.
- Obtain independent first opinions before showing one reviewer's conclusion to another.
- Require counterarguments, failure modes, licensing/security risks and tests that could disprove the proposal.
- Do not force consensus. Keep minority objections in the PR.
- Never claim that an external AI reviewed a change unless an attributable response, run log, review or commit exists.
- No paid APIs, credits, overages or chargeable trials. Do not send secrets, .env, private DBs or restricted data to another service.
- External agents must use isolated branches/PRs; they cannot deploy, merge main, change production data or activate billing without explicit authorization.

## Review record

For each material PR, record:
- Goal and PR/commit;
- ChatGPT contribution and tests;
- Reviewer A model, date and evidence link;
- Reviewer B model, date and evidence link;
- Agreement and disagreements;
- Objective tests and decision rationale;
- Unresolved risks/blockers.

## Reviewer prompts

1. What is the most serious failure mode we have missed?
2. What requirement could this violate?
3. What would you reject, and why?
4. What test could prove this design wrong?
5. Is there a simpler, cheaper, safer and more reversible option?
6. Are there licensing, security, data-provenance, performance or hosting limits that invalidate the plan?

## Actual connection status — 03/12/2026

- Claude: GitHub App and guarded Action installed in the TIL repository, but its first test skipped the Claude invocation because the owner OAuth secret was absent. No Claude analysis has yet happened.
- Adapta ONE: browser session is open, but the current browser connection can inspect screenshots/read pages and navigate; it cannot type/click in the chat. Adapta says its in-product models do not have public API access. No prompt was sent in this session.
- Antigravity: dashboard is open but reports no connected instance. Remote Agents require an eligible Google AI plan. No Antigravity task has run in this session.
- Gemini, Perplexity, Cursor, OpenCode: no authenticated execution connector has been confirmed in this session.
- Therefore, this repository has not yet received external-model peer review. Do not mark the current work as multi-AI approved.

## Disagreement policy

Evidence and reproducible tests outweigh popularity or majority vote. Security, authorization and licensing outweigh convenience. If disagreement remains unresolved, record it, limit exposure, and preserve rollback rather than silently selecting the easiest opinion.
