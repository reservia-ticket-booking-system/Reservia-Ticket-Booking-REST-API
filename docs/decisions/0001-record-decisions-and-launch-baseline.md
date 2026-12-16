# 0001. Record decisions as ADRs and set the launch baseline

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** M. Jahan Walid (Product Owner), Claude (tech lead)

## Context

Reservia has a working NestJS backend in `reservia/` (main at `c2ff488`, all
student branches merged). It must become a live, industry-grade product in
about 7 days (target 2026-12-24) and later a commercial product. The faculty
will check that decisions, DevOps and tracking are visible. Several people and
an AI agent will work on the same repository, so decisions need to be written
down where the code lives.

## Decision

1. **Decisions are recorded as ADRs** in `docs/decisions/`, one file per
   decision, named `NNNN-short-title.md` (Context, Decision, Consequences).
   ADRs are not edited after acceptance; a later ADR supersedes an earlier one.
2. **Tracking** uses a Trello board for tasks, `CHANGELOG.md` for changes and a
   clear description on every PR. `CLAUDE.md` holds the rules for agents;
   `docs/LAUNCH_BRIEF.md` holds the goal and plan.
3. **Same repository, same backend.** We harden and extend the existing NestJS
   backend instead of rewriting it. The frontend and infrastructure will live
   in this repo too.
4. **Branching:** one feature per branch, PR into `main`, the Product Owner
   merges, `main` stays deployable.
5. **Baseline assumptions** (each will get its own ADR when settled):
   - Market: event and concert ticketing in Bangladesh.
   - Hosting: paid, provider chosen later with the Product Owner.
   - Payments: a real gateway in sandbox mode for launch.

## Consequences

- Every PR that makes a real decision adds an ADR and a `CHANGELOG.md` entry.
- New contributors (and agents) can read `CLAUDE.md`, the brief and the ADRs
  to understand why things are the way they are.
- Keeping the existing backend saves time, but we inherit its gaps
  (`synchronize: true`, no rate limiting, no containers yet); those are fixed in
  the Day 1 backend PRs.
