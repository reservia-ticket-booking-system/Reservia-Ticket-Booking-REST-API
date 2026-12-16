# 0002. Repository structure and branching

- **Status:** Accepted
- **Date:** 2026-12-17
- **Deciders:** M. Jahan Walid (Product Owner), tech lead
- **Supersedes:** point 4 (branching) of ADR 0001

## Context

Notes, READMEs and agent files were spread over the repository root and the
`reservia/` backend folder. For the defence the team wants the code folder to
contain code only, and wants to remove all documents in one step. The team
also wants a release flow where `main` only changes when the product goes
live.

## Decision

1. **`reservia/` holds code and its config only.** No READMEs, notes, or
   code comments. Explanations live in ADRs and PR descriptions.
2. **Every document lives in `docs/`** (guide, brief, progress, changelog,
   ADRs, backend READMEs). The team deletes `docs/` before the defence, so
   no code, script or pipeline may read from it.
3. **Branches:**
   - `main` is production. It is updated from `dev` on launch day only.
   - `dev` is the integration branch. All PRs target `dev`.
   - Work branches start from `dev`: `feature/*`, `fix/*`, `chore/*`,
     `ci/*`, `docs/*`.
   - Anything that lands on `main` directly is merged back into `dev`
     straight away so the branches do not drift.
4. **Commits** are written plainly by the author, with conventional
   prefixes, and carry no tool or generator lines.

## Consequences

- Reviewers find every document in one place.
- Removing `docs/` before the defence leaves a clean, working repository.
- Developers must read `docs/` while it exists; the code itself carries no
  explanations.
- `dev` was fast-forwarded to `main` (it was 3 commits behind) before this
  change.
