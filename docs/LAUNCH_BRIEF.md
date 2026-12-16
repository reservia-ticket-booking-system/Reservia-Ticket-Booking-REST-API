# Reservia – Launch Brief

Owner / Product Owner: M. Jahan Walid.

## Goal
Turn the existing Reservia NestJS backend into a live, usable, industry-grade product within 7 days (deadline about 2026-12-24). The faculty will judge it by opening a live link and using the website. Longer term: a commercial product that earns money.

## Repository
- GitHub: https://github.com/reservia-ticket-booking-system/Reservia-Ticket-Booking-REST-API (organization, transferred from pronoyrahman; full history kept).
- Backend code lives in reservia/ (NestJS 12 ESM, TypeORM, PostgreSQL). main = c2ff488, all branches merged.
- Work in the SAME repo. Do not rewrite the backend; harden and extend it.

## Decisions so far
- Market (assumed): event and concert ticketing in Bangladesh.
- Hosting: will be bought; providers decided together later (ask before choosing or paying).
- Payments: real gateway in sandbox for launch; live money needs business documents later.
- Tracking: Trello board for tasks, plus docs/decisions/ (one ADR per decision), CHANGELOG.md, and a clear description on every PR.

## Faculty requirements (all must be visible)
Dockerization; deployment; industry-grade backend; cost estimation; Trello; DevOps; security testing; Figma design; Kubernetes; GitHub Actions CI/CD; migrations; IP blocking with Redis; proper networking; database indexing; admin dashboard with charts (pie, scatter, etc.) and full admin control; rate limiting; AI chatbot.

## 7-day plan
1. Day 1: setup files; backend: migrations (synchronize off), indexes, helmet, CORS, Redis rate limit and IP block; Dockerfile, docker-compose (api + postgres + redis + nginx), GitHub Actions CI.
2. Day 2: Next.js frontend skeleton and design system; first deploy of backend and database.
3. Day 3: customer flows: browse, seat map, hold, booking, payment (sandbox), QR ticket.
4. Day 4: organizer pages and admin dashboard with charts.
5. Day 5: AI chatbot, Kubernetes manifests, CD (auto deploy), security tests.
6. Day 6: full testing, polish, Figma design system and key screens, cost estimation, Trello update.
7. Day 7: buffer, final deploy, demo accounts and a short guide for the faculty.

## Working rules
- One feature per branch from `dev`, PR into `dev`, Product Owner merges. `dev` goes into `main` on launch day. Keep both deployable.
- Ask the Product Owner before: anything destructive, paid services, connecting external accounts, sensitive credentials, production deploys, major architecture changes. Decide routine, reversible things yourself and note them in the PR.
- Never commit secrets. .env stays out of Git; keep .env.example current.
- Before adopting a popular GitHub skill, tool or library, tell the Product Owner in one line why.
- Report progress in short updates: what was done, what is next, what is blocked.
