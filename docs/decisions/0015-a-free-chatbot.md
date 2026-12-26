# 0015: A free chatbot

Date: 2026-12-26 · Status: proposed, accepted when Walid merges it

## Context

The website needs an assistant that answers questions about events, payment, refunds
and the own bookings. Walid's condition: it must be free.

| Choice | Cost | Limits (reported) | Problem |
| --- | --- | --- | --- |
| Google Gemini, free plan | 0 | 500 a day, 15 a minute | Google may use the texts |
| Groq, free plan | 0 | 100 a day, 10 a minute | Too few questions |
| Own model with Ollama | 0 | none | Too heavy for a server with 4 GB |

## Decision

- **Google Gemini with the small model `gemini-3.5-flash-lite`.** The most free
  questions, and no card.
- **The address, the model and the key are settings.** Free plans change often. With
  the common `chat/completions` format another provider needs no new code.
- **It only reads.** It cannot book, pay or cancel. A wrong answer can then confuse
  somebody, but not change anything.
- **It gets our own data with every question:** the rules with the real settings, the
  next 40 open events, and for a customer the last 5 own bookings. The server chooses
  the bookings from the login, not the model. So nobody can talk it into showing the
  bookings of somebody else.
- **Private data stays here.** Google writes that people may read texts of the free
  plan, and asks not to send personal data. Names, mails and phone numbers of the
  account are never sent. Mail addresses, phone numbers, ticket numbers and transaction
  IDs that somebody types are replaced with `[hidden]`, also in the answer.
- **Own limits below those of Google**, counted in Redis. If Redis is down the
  assistant stops, because without counting one person could use up everything.
- **No talk is stored**, not in the database and not in the log.

## Consequences

- Booking number, event, seats, price and status of the own bookings do go to Google,
  without a name. The chat window must say this before the first question.
- A name or an address that somebody types is not recognised. The window should ask
  people not to write private things.
- The model can be wrong. The window should say so and point to the real pages.
- With more than 40 open events it does not know the later ones. It is told how many
  there are.
- When the website earns money, look at a paid plan: Google then does not use the texts.
