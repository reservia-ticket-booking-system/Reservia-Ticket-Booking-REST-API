# Checks on every pull request

GitHub runs these checks by itself for every pull request into `dev` or `main`,
and once more after the merge. The file is `.github/workflows/ci.yml`. The
repository is public, so this costs nothing.

| Check | What it does |
| --- | --- |
| Backend | Lint, unit tests, build, migrations match the code, end-to-end tests |
| Website | Lint, types, build |
| Browser tests | Uses the real website and backend like a person: register, book, pay, scan |
| Docker | Builds and starts everything with `docker-compose.yml` and opens three pages, with and without HTTPS |

The four run side by side, each on its own empty machine with its own database. No
real password or key is used, so nothing has to be saved in the GitHub settings.

The Docker check opens HTTPS on port 18443, because port 443 was already taken on the
machine of GitHub.

After a merge into `main` a second file, `.github/workflows/deploy.yml`, can update the
server. It is off until somebody sets it up, see [SERVER.md](SERVER.md).

## When a check is red

1. Open the pull request and press **Details** next to the red check.
2. The step with the red cross shows the mistake.
3. For **Browser tests** there is also a file `browser-report` at the bottom of the
   **Summary** page. Unpack it and open `index.html`: it has a picture of every
   test that failed.
4. Fix it on the same branch and push. The checks start again.

## Run the same on a PC

| Check | Folder | Command |
| --- | --- | --- |
| Backend | `reservia` | `npm run lint`, `npm test`, `npm run build`, `npm run migration:check`, `npm run test:e2e` |
| Website | `reservia-frontend` | `pnpm check` |
| Browser tests | `reservia-frontend` | `pnpm test` |
| Docker | main folder | `docker compose up -d --build` |

`npm run test:e2e` must not run twice within one minute, because one test finds the
numbers of the last run in Redis.
