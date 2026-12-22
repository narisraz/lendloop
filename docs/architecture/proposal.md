# LendLoop: proposal

Status: approved on 2026-12-22. The rules are in
[criteria.md](../acceptance/criteria.md).

## Life of a loan

A request and the loan it becomes are one document, so its history stays in one place.

```mermaid
stateDiagram-v2
  [*] --> pending: borrower asks
  pending --> approved: owner approves
  pending --> declined: owner declines, tool removed, or dates taken
  pending --> cancelled: borrower cancels
  approved --> cancelled: borrower cancels before the start
  approved --> returned: owner confirms the return
```

"Overdue" is not a status. It is an approved loan whose end date has passed, so no job has to keep it up to date.

## Notifications

```mermaid
sequenceDiagram
  participant App
  participant Convex
  participant n8n
  App->>Convex: approve request
  Convex->>Convex: save loan and notification in one transaction
  Convex->>n8n: signed event
  n8n->>n8n: check signature, send message
  n8n->>Convex: signed write-back (sent or failed)
  Note over Convex,n8n: No answer: Convex retries, then marks it failed
```

## Layers

- `convex/lib`: pure rules (dates, overlap, signature), unit tested.
- `convex/*.ts`: functions. Each one checks who is calling, then applies the rules.
- `app` and `components`: screens. They hide what a user cannot do, and never decide it.

## Tests

- Unit: pure rules.
- Integration, the largest share: Convex functions on an in-memory backend, with the normal case, each refusal, and what is written.
- End to end: one path per story in a browser.
- The matrix script fails CI when a criterion has no test.
