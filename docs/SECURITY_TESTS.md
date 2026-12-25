# Security test

Done on 26 December 2026 on the whole project as it runs with Docker: nginx, website,
API, PostgreSQL and Redis, with demo data. Everything ran on our own machine.

**Result:** no attack got through. The scans found two weak places, old software in
images, and both are fixed. What is still open is at the end.

## Attacks

Tried against the running API from inside the Docker network, which is closer than
any visitor can get.

| Attack | What happened |
| --- | --- |
| Made-up login tokens: without signature, with a guessed key, with an empty key, with the role changed to admin | All refused, `401` |
| A customer calls ten admin routes, such as users, statistics, payments and blocked addresses | All refused, `403`. Without a login `401` |
| An organizer calls five admin routes | All refused, `403` |
| A customer opens or cancels the booking of somebody else, or reads that ticket and its QR key | All refused, `403` |
| Database commands in the search, the sorting, the page number and the id | Found nothing, no delay, or `400` |
| Database commands and objects instead of mail and password | `400` |
| Register or change the own profile with `role: admin` | `400`, the role stays customer |
| Guess a password | After 5 wrong tries this address is locked out, even with the right password. The owner can still log in from elsewhere |
| 30 logins in a row with different accounts | `429` after 10, then the address is blocked and gets `403` on every page |
| 360 reads in one moment | 300 answered, the rest `429` |
| Find out whether a mail address has an account | Login and “forgot password” answer the same for both |
| Call from another website (CORS) | No permission. Only our own address gets it |
| Very large or broken request | `413` and `400`, without a look into the code |
| Reach other files through `/uploads/` | `404` |
| Swagger and the numbers for monitoring | Closed, `404` |
| A visitor writes a false address into `X-Forwarded-For` | nginx throws it away. The visitor cannot get past a block, or get somebody else blocked |

## Way in from outside

| Checked | Result |
| --- | --- |
| Ports that Docker opens | Only `8080` of nginx. API, website, PostgreSQL and Redis have none |
| User inside the containers | Nobody is root: `nginx`, `node`, `postgres`, `redis` |
| API writes into its own program | Not allowed |
| Headers of the website | CSP, HSTS, `nosniff`, no frames, strict referrer |

## Scans

| Tool | What it looked at | Result |
| --- | --- | --- |
| OWASP ZAP, baseline scan | The website from outside | 57 checks passed, 0 failed, 5 hints, see below |
| `npm audit` | Packages of the API | Live packages: 0 before and after. Tools for developers: some, now 0 |
| `pnpm audit` | Packages of the website | 0 |
| gitleaks | All 114 commits of all branches | No secret. One false alarm, a sample text of the Nest template |
| Trivy | Our Docker and Kubernetes files | Nothing high or critical. 5 medium, 29 low |
| Trivy | The images that run | See the next table |

Known holes in the images, critical and high ones:

| Image | Before | Now | What is left |
| --- | --- | --- | --- |
| API, website | 0 critical, 26 high each | 0 critical, 3 high each | One hole in BusyBox, counted three times. It needs a download over FTP, we have none |
| nginx | 5 critical, 34 high | 0 critical, 9 high | BusyBox |
| Redis | 0 critical, 9 high | the same | BusyBox |
| PostgreSQL | 2 critical, 114 high | the same | One critical is in `gosu`, which does not run here. The other is in the XML library, and there is no newer version yet. The API never sends XML |

## Fixed because of this test

1. **nginx had known holes**, four critical ones among them. The image we used was not
   renewed for two months. Now it is the official one, still without root.
2. **The images of the API and the website carried `npm`**, which nothing needs there.
   It had 23 of the 26 high findings. It is gone.
3. The unused package `@nestjs/mau` is gone, and the tools for developers are up to
   date.

## The hints of ZAP

| Hint | Why it stays |
| --- | --- |
| The CSP allows scripts inside the page | Next.js needs it for pages that are prepared in advance. React shows text of users only as text, and scripts of other websites are refused, except the one of Google for the login |
| Forms have no extra token | The website refuses forms from another address, and the login cookie is not sent with them. A browser test guards it |
| Text from the link appears in the page | It is only the chosen filter, and it is escaped |
| A redirect has no content type, a login form was found | No problem, only information |

## Tested on every pull request

- `safety.spec.ts` in the browser: closed pages, pages of another role, a made-up
  login, the booking of somebody else, no token in the page, forms from another
  website, headers.
- The API: sessions and stolen cookies, wrong passwords, limits and blocked
  addresses, the code by mail, Google logins for another website, new passwords.

## Still open

- **Not tested online.** HTTPS, the firewall and the real address of the server come
  with the server. Test again then.
- The scan of ZAP only looks. It did not attack and was not logged in.
- Nobody from outside the team has tested it.
- No protection against a very large attack from many addresses. That needs a service
  in front of the server.
- Admins log in with a password only, without a second step.
- If Redis stops, the site stays open without limits. That was decided in ADR 0004.
- Images get old. Renew them once a month, see [DOCKER.md](DOCKER.md#update).

## Do it again

Start the project with Docker first. The Trivy line works for every image.

```bash
docker run --rm --network host zaproxy/zap-stable zap-baseline.py -t http://localhost:8080 -I
```
```bash
docker run --rm -v .:/repo zricethezav/gitleaks git /repo
```
```bash
docker run --rm -v /var/run/docker.sock:/var/run/docker.sock aquasec/trivy image --severity HIGH,CRITICAL reservia-api
```
```bash
cd reservia && npm audit
```
```bash
cd reservia-frontend && pnpm audit
```
