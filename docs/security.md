# Security and privacy

## Who can do what

Every rule is checked in Convex. The screens hide what a person cannot do, but
nothing depends on that.

- **Identity comes from the token that Clerk signed**, never from an argument.
  No public function accepts "who I am" as a parameter.
- **One public query is open to visitors.** It returns a name and a category for
  each tool. All other public functions refuse a caller who is not signed in.
- **Ownership and roles are checked by the business rules themselves.** Only the
  owner answers a request, only the borrower cancels it, only an admin removes
  someone else's listing.
- **Nobody can become an admin from the app.** The role is changed by an
  internal function, run from the Convex CLI or dashboard.
- **Arguments are validated** by type in Convex, then by the business rules:
  lengths, real dates, no overlap.

A tool cannot be lent twice for the same day, even when two approvals arrive
together: Convex runs each mutation as one serializable transaction.

## Between Convex and n8n

| Risk                              | Answer                                                                                      |
| --------------------------------- | ------------------------------------------------------------------------------------------- |
| Someone forges a call             | HMAC-SHA256 over the time and the body, checked on both sides. A bad signature gets a 401   |
| Someone replays an old call       | A call older than five minutes is refused                                                   |
| A secret leaks                    | There is one secret per direction, so a leak does not open both                             |
| The same event arrives twice      | n8n skips event keys it has already seen                                                    |
| The same result is reported twice | "Sent" is final, so repeating it changes nothing                                            |
| n8n is down                       | Convex tries 5 times, waiting 1, 2, 4 then 8 minutes, and then shows the message as failed  |
| An email cannot be sent           | n8n tries 3 times, reports the failure to Convex, and the error workflow warns the operator |

An event is marked as seen before its email is sent. If n8n crashes between the
two, that email is lost rather than sent twice.

## Secrets

- Secrets live in environment variables (Convex, Next.js) and in the encrypted
  credentials of n8n. None is in the code, the Git history or the exported
  workflows.
- Workflows cannot read environment variables: `N8N_BLOCK_ENV_ACCESS_IN_NODE`
  is on.
- Convex refuses to deploy when one of its variables is missing.
- The CI creates new signing secrets for each run and hides them in its logs.
- Locally, n8n and the mail server only listen on `127.0.0.1`.

## Personal data

The rule: each place gets only what it needs.

| Place           | What it holds or receives                                                     |
| --------------- | ----------------------------------------------------------------------------- |
| Public page     | Tool names and categories. No person, no description, no id                   |
| Other neighbors | First name (or the name on the account) and badge. Never an email address     |
| Convex          | Name, email, role, badge, listings and loans. No phone number, no address     |
| n8n             | Event key and type, tool name, dates, and the name and email of the recipient |
| Logs            | Convex logs the event key when a delivery fails, not the name or the email    |

- **n8n is told nothing about the other person.** The event key contains the id
  of the loan, which is of no use without access to Convex.
- **n8n does not keep successful runs.** Failed runs are kept for 7 days, so
  that they can be understood. They contain the message, so the recipient's name
  and email too.
- **Email addresses are read when a message is sent**, not copied into the
  notification. A changed address is used at once.

## Known limits

- A signed call captured on the network could be replayed for five minutes. For
  `/n8n/overdue`, the answer contains names and email addresses. HTTPS prevents
  the capture, so it is required outside a local machine.
- There is no rate limit, and no way to delete an account from the app.

[Before production](production.md) says what to do about them.
