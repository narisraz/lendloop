# Contexts and layers

The API is split by business context, then by layer, under
`apps/api/src/contexts/`.

| Context         | Role                                                     | Aggregate      |
| --------------- | -------------------------------------------------------- | -------------- |
| `members`       | The neighbors, their role and the Trusted Lender badge   | `Member`       |
| `catalog`       | The tools on the board                                   | `Tool`         |
| `lending`       | Requests, answers, loans, returns and late loans         | `Loan`         |
| `notifications` | The messages n8n sends, their retries and their activity | `Notification` |

| Layer            | Holds                                                     | May import                |
| ---------------- | --------------------------------------------------------- | ------------------------- |
| `domain`         | Entities, value objects, events, errors, repository ports | `shared/domain`           |
| `application`    | One class per use case, event handlers, other ports       | `domain`                  |
| `infrastructure` | Convex tables, repositories, screen reads, the n8n call   | `domain`, `application`   |
| `presentation`   | Convex functions and HTTP routes: check input, delegate   | all layers of its context |

`testing/` holds the in-memory repositories the unit tests use.

## Rules

`apps/api/src/architecture.spec.ts` fails when one of these is broken:

1. `domain` and `application` import neither Convex nor any library.
2. A layer imports inner layers only.
3. A context is imported through its `index.ts` only.
4. Contexts depend on each other in one direction: `notifications` → `lending`
   → `catalog` → `members`.

## How contexts work together

- **Downwards, with a facade.** `lending` asks `CatalogFacade` for a tool.
- **Upwards, with a port or an event.** `catalog` must know whether a tool is on
  loan, but not what a loan is: it declares the port `ToolLoans`, and `lending`
  implements it. When a tool is removed, `catalog` publishes `ToolRemovedEvent`
  and `lending` declines the open requests.
- `src/container.ts` is the only file that knows every context. It gives each
  class what it needs and subscribes the event handlers.

Handlers run in the transaction of the use case that publishes. A loan and its
notification are therefore saved together or not at all.

## What Convex imposes

Convex only looks for functions in `apps/api/convex/`. The files there re-export
the `presentation` layers, and `schema.ts` puts the tables together.

## Moving off Convex

Rewrite `infrastructure`, `presentation`, `container.ts` and the hooks of
`apps/web`. The rules and the use cases stay. The new database must run each use
case as one serializable transaction, or a tool could be lent twice.
