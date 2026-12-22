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

Dependencies point inwards only. `convex/architecture.test.ts` fails when they do not.

- `convex/domain`: the rules (life of a loan, who may do what, dates). Plain TypeScript.
- `convex/application`: one use case per action, and the ports it needs (`ports.ts`).
- `convex/infrastructure`: the Convex adapters, sign-in, signatures.
- `convex/*.ts`: entry points. They check the input, then run a use case.
- `app` and `components`: screens. They reuse the domain rules to hide what a user cannot do. The server always decides.

Writes go through ports. Reads (lists and views) query Convex directly: live queries are the reason to use Convex, and a port would hide them.

Moving to another database means rewriting the adapters, the entry points, the reads and the hooks that call them. The rules and use cases stay. The new adapter must run each use case as one serializable transaction, events included, or a tool could be lent twice.

## Tests

- Unit: the domain and use cases, with ports in memory.
- Integration: Convex functions on the `convex-test` backend, with the normal case, each refusal, and what is written.
- n8n: the real workflows, called with signed and forged requests.
- End to end: one path per story in a browser.
- The matrix script fails when a criterion has no test.
