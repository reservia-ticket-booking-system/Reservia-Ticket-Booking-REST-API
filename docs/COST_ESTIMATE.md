# Cost estimate

What it costs to run Reservia. As of 26 December 2026. 1 USD is counted as 123 BDT.

**Paid so far: about 450 BDT** ($3.68) for the domain `reserviabd.com`, one year. The
server is paid with $100 of free Azure credit for students, about $81 for three months.
GitHub with its automatic checks is free for a public repository.

The prices come from a web search, because the price pages could not be opened from
the machine this was written on. Check them again before buying.

## What the project needs

| Measured | Value |
| --- | --- |
| API with 500 people at the same time | at most 465 MB of memory |
| The same with one event of 5000 seats | at most 715 MB |
| Monitoring | about 420 MB, limited to 1.5 GB |
| Images of API and website | 512 MB and 342 MB |

PostgreSQL, Redis, nginx, the website and the system come on top. So 4 GB is a
sensible start, and 2 GB is too tight as soon as the server also builds the images.
The 500 people were measured on a machine with 4 cores. A server with 2 cores
will manage fewer, this was not measured.

## Three ways

Per month, without tax:

| | A: only for the defence | B: real start | C: growth |
| --- | --- | --- | --- |
| For | One month online | First real customers | Many events at once |
| Server (DigitalOcean) | $24, 4 GB, 2 cores | $24, 4 GB, 2 cores | $48, 8 GB, 4 cores |
| Backup of the server | none | $4.80, weekly | $14.40, daily |
| Domain `.com`, $11 a year | $11 once | $0.92 | $0.92 |
| Mail | free | free | from $9 |
| Certificate for HTTPS | free | free | free |
| **Together** | **$35 once** | **$29.72** | **$72.32** |
| **In BDT** | **about 4,300 once** | **about 3,660** | **about 8,900** |
| **First year** | | **about 43,900** | **about 106,700** |

Recommended: **A** for the defence. It turns into B by keeping the server and
switching the backup on.

- **Tax:** foreign online services can come with 15 % VAT in Bangladesh. For B that is
  up to about 530 BDT a month more. Ask the provider and the bank of the card.
- **Hetzner** was the cheap choice for a long time. It raised its prices in 2026, and
  the numbers for Singapore differ from page to page. Compare again before buying.
- **Kubernetes** costs nothing on our own PC. The live site does not need it.

## Mail

| Service | Free | After that |
| --- | --- | --- |
| Brevo | 300 a day | from about $9 a month |
| Resend | 3,000 a month | $20 a month for 50,000 |

A new customer with one booking causes about four mails: the code, a welcome, the
ticket, and the message to the admin that money came in. 300 mails a day are enough
for about 75 such customers a day. A normal Gmail account is not made for this, its
limit is low and can change without notice.

When an event with many bookings is cancelled, everybody gets a mail at once. What is
over the daily limit waits, but only for 3 days. With 300 mails a day that is about 900
people. For a bigger event take a paid month first.

## What each payment costs

| Way | Cost | On 100 tickets of 800 BDT |
| --- | --- | --- |
| Personal bKash number, as now, cash out at an agent | 18.50 for each 1,000 | 1,480 BDT |
| bKash merchant account | about 1.5 %, bKash does not publish it | about 1,200 BDT |
| SSLCommerz, for cards and all wallets | about 2 to 2.5 %, plus a one-time fee | 1,600 to 2,000 BDT |

- With a personal number an admin checks every payment by hand. That costs time.
- A merchant account needs business papers. Ask bKash and SSLCommerz for a written
  offer: the pages about their fees do not agree with each other.

## Chatbot

**0 BDT.** It uses the free plan of Google Gemini, which needs no card.

- Reported limits: 15 questions a minute and 500 a day for the small model. The page
  of Google AI Studio shows the real ones for our key.
- Reservia stops at 400 questions a day by itself. As long as no billing is switched on
  for the key, Google cannot send a bill. Then the answer is "no questions left".
- On the free plan Google may read and use the texts. What we do about it is in
  [ADR 0015](decisions/0015-a-free-chatbot.md).

## Not in this estimate

- Work time of the team.
- Advertising, business papers, and a person who answers customers.

## Sources

- Server: [DigitalOcean prices](https://www.digitalocean.com/pricing/droplets),
  [backup prices](https://docs.digitalocean.com/products/backups/details/pricing/)
- Domain: [Cloudflare, `.com`](https://domains.cloudflare.com/tlds/com)
- Hetzner: [price change](https://docs.hetzner.com/general/infrastructure-and-availability/price-adjustment/)
- Mail: [Brevo](https://www.brevo.com/pricing/), [Resend](https://resend.com/pricing),
  [limits of Gmail](https://support.google.com/mail/answer/22839)
- VAT: [Bangladesh, foreign digital services](https://www.vatcalc.com/bangladesh/bangladesh-vat-on-foreign-digital-services/)
- bKash: [cash out](https://www.bkash.com/en/products-services/cashout-from-agent)
- bKash as a merchant: [guide by EOMSBD](https://eomsbd.com/article/bkash-payment-gateway-integration-for-ecommerce-websites-in-bangladesh-%E2%80%94-complete-guide-2026/74)
