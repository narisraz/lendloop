# LendLoop

A tool-lending board for a neighborhood. Neighbors list the tools they own, ask
to borrow each other's, and get an email when something happens to their loan.

- **Visitors** see the names and categories of the listed tools.
- **Neighbors** list tools, ask for dates, approve or decline, and confirm
  returns.
- **Admins** remove any listing, see every loan and mark a "Trusted Lender".

Built with Next.js (App Router), Clerk, Convex, n8n and TypeScript.

| Document                                                 | What it answers                                |
| -------------------------------------------------------- | ---------------------------------------------- |
| [Security and privacy](docs/security.md)                 | Who can do what, which data goes where         |
| [Before production](docs/production.md)                  | What I would change before real users arrive   |
| [Contexts and layers](docs/architecture/contexts.md)     | Where the code goes, and the rules it follows  |
| [Loans and notifications](docs/architecture/proposal.md) | The life of a loan, step by step               |
| [Acceptance criteria](docs/acceptance/criteria.md)       | Every rule, and whether the brief asked for it |

## How it works

```mermaid
flowchart LR
  Browser -->|sign-in| Clerk
  Browser -->|queries and mutations, with the Clerk token| Convex
  Convex -->|signed event| n8n
  n8n -->|signed result| Convex
  n8n -->|email| Neighbor
```

- **Next.js** (`apps/web`) shows the screens. It holds no business rule.
- **Convex** (`apps/api`) stores the data and decides who may do what.
- **n8n** (`n8n/`) sends the emails. It never decides who receives one.

A loan and its notification are saved in the same transaction. If n8n is down,
the loan is still saved and Convex tries again later.

## Run it locally

You need Node.js 22, Docker, and a free [Clerk](https://clerk.com) account.
Everything else runs on your machine, and no email leaves it.

### 1. Install

```bash
npm ci
```

### 2. Set up Clerk

In a new Clerk application:

1. Turn on sign-in by email code.
2. Activate the [Convex integration](https://dashboard.clerk.com/apps/setup/convex)
   and copy the Frontend API URL it shows.
3. Under **Sessions → Customize session token**, add these claims. Without them,
   Convex does not know the email address and refuses the account.

   ```json
   {
     "email": "{{user.primary_email_address}}",
     "given_name": "{{user.first_name}}"
   }
   ```

Then copy `apps/web/.env.example` to `apps/web/.env.local` and fill it in:

| Variable                            | Value                              |
| ----------------------------------- | ---------------------------------- |
| `NEXT_PUBLIC_CONVEX_URL`            | `http://127.0.0.1:3210`            |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | From the API keys page of Clerk    |
| `CLERK_SECRET_KEY`                  | From the same page. Keep it secret |

### 3. Start n8n

This creates new secrets, then starts n8n with its credentials and workflows
already loaded:

```bash
for name in CONVEX_TO_N8N_SECRET N8N_TO_CONVEX_SECRET N8N_ENCRYPTION_KEY; do echo "$name=$(openssl rand -hex 32)"; done > n8n/.env
docker compose -f n8n/docker-compose.yml up -d
```

Add `TIMEZONE=Europe/Paris` to `n8n/.env`, for example, to choose the time zone
of the 8:00 reminder. The default is UTC.

### 4. Start Convex

```bash
cd apps/api
npx convex dev
```

When asked, choose to run Convex **locally, without an account**: the n8n
workflows call it on this machine. Convex then reports missing environment
variables. Leave it running, and set them from a second terminal:

```bash
cd apps/api
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://your-app.clerk.accounts.dev
npx convex env set N8N_WEBHOOK_URL http://127.0.0.1:5678/webhook/lendloop
grep _TO_ ../../n8n/.env > .env.n8n && npx convex env set --from-file .env.n8n; rm .env.n8n
```

| Variable                  | Value                                               |
| ------------------------- | --------------------------------------------------- |
| `CLERK_JWT_ISSUER_DOMAIN` | The Frontend API URL from step 2                    |
| `N8N_WEBHOOK_URL`         | The n8n webhook that receives loan events           |
| `CONVEX_TO_N8N_SECRET`    | Signs what Convex sends. Same value as `n8n/.env`   |
| `N8N_TO_CONVEX_SECRET`    | Signs what n8n sends back. Same value as `n8n/.env` |

### 5. Start the app

```bash
npm run dev:web
```

| Address                 | What it is                                          |
| ----------------------- | --------------------------------------------------- |
| <http://localhost:3000> | LendLoop                                            |
| <http://localhost:8025> | Mailpit: every email the app sends lands here       |
| <http://localhost:5678> | n8n. It asks you to create a local account at first |

Next time, `npm run dev` starts Next.js and Convex together.

### Try it with two people

With a Clerk development instance, any address with `+clerk_test`, such as
`tom+clerk_test@example.com`, signs in with the code `424242`. Use a private
window for the second person.

To make someone an admin, let them sign in once, then run from `apps/api`:

```bash
npx convex run members:setRole '{"email":"ada+clerk_test@example.com","role":"admin"}'
```

## The n8n workflows

The exported files are in [`n8n/workflows`](n8n/workflows). They contain no
secret.

| Workflow            | Starts when               | What it does                                                                                   |
| ------------------- | ------------------------- | ---------------------------------------------------------------------------------------------- |
| `loan-notification` | Convex posts a loan event | Checks the signature, skips events already seen, sends the email, reports the result to Convex |
| `overdue-reminders` | Every day at 8:00         | Asks Convex for the late loans, reminds each borrower once a day, reports the results          |
| `call-Convex`       | Another workflow needs it | Signs a call to Convex and sends it, with up to 5 tries                                        |
| `failed-runs`       | Another workflow fails    | Emails the operator the name of the workflow, the step and the reason                          |

To see the daily reminder without waiting, open `overdue-reminders` in n8n and
use its manual trigger. A loan cannot start in the past, so first change the
dates of an approved loan in the Convex dashboard.

## Tests

| Command              | What it checks                                                 | Needs           |
| -------------------- | -------------------------------------------------------------- | --------------- |
| `npm test`           | Business rules, Convex functions, and the architecture         | Nothing         |
| `npm run test:n8n`   | The real workflows, with signed and forged calls               | See the CI file |
| `npm run test:e2e`   | The whole app in a browser, with an accessibility check        | Steps 2 to 4    |
| `npm run acceptance` | Runs `npm test`, then shows which criteria have a passing test | Nothing         |

Every criterion has an id, such as `E2.3-6`, and its test carries the same id.
[The CI](.github/workflows/ci.yml) runs all of them against real Clerk, Convex
and n8n, and fails if one criterion has no passing test.

## License

Shared for evaluation only. See [LICENSE](LICENSE).
