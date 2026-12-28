# 0006: Login sessions, real logout and wrong passwords

Date: 2026-12-24 · Status: accepted by Walid

## Context

A login gave one token for an hour. After that the user had to log in again. A
stolen token kept working after logout. Wrong passwords were counted per IP
only, so many computers together could keep guessing one account.

## Decision

- **Two tokens.** A 15-minute access token in the answer, and a long refresh
  token in a cookie that JavaScript cannot read (`HttpOnly`, `SameSite=Strict`,
  path `/auth`, `Secure` in production). We did not put the refresh token in the
  JSON answer, because a harmful script on the site could steal it there.
- **A row in `sessions` for every login.** Every request checks it, so a logout
  works at once. The table keeps a hash of the token, not the token.
- **A new refresh token on every use.** When an old one comes back after more
  than 30 seconds, somebody copied it, and that login is closed.
- **7 days without use** for customers and organizers, **1 day** for admins.
- **Wrong passwords:** 5 from one IP close that account for that IP, 20 from all
  IPs close password login of the account, both for 15 minutes. The owner gets
  a mail about the second one. We did not close the account after 5 from
  anywhere, because then anybody could lock out somebody else.

## Change of 2026-12-28

- **20 wrong passwords no longer close the account for everybody.** With many
  computers anybody could keep the owner out. Now they close it for every IP that
  already typed a wrong one. An IP without a wrong password gets one try.
- The price: somebody with many IPs gets one more guess from each new one. The limits
  per IP, the mail and the audit log stay.
- **IPv6 counts per `/64` network**, because one person has a whole network of
  addresses.
- **Without Redis the server counts in its own memory**, with the same rules and at
  most 10,000 counters. A restart forgets them.

## Consequences

- The website and the API must share one site, for example `reservia.com` and
  `api.reservia.com`. With two different sites the cookie is not sent.
- Everybody has to log in once more after this change.
- The counters are in Redis. The other limits stop when Redis is down (ADR 0004).
- Users who are logged in stay logged in while the account is locked. Google
  login and a password reset work too.
