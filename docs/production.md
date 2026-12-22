# Before production

What I would change before real neighbors use LendLoop, most important first.

## Must have

1. **Accounts and domains.** A production Clerk instance on our own domain. A
   development instance accepts test addresses with a known code. HTTPS
   everywhere.
2. **Account deletion and export.** A Clerk webhook tells Convex that an account
   is gone. Convex then removes the name and the email, and keeps the loan
   history without them.
3. **Rate limits** on listing a tool, asking for a loan, and the two n8n routes.
4. **n8n on a server of its own**, with PostgreSQL instead of its default SQLite
   file, backups, and an editor that is not open to the internet. The address of
   Convex, now `host.docker.internal:3211` in `call-Convex`, must be changed.
5. **A real email provider** instead of Mailpit, with SPF, DKIM and DMARC, and
   real sender and operator addresses in the workflows.
6. **Monitoring.** An alert when notifications fail or stay pending. Today, if
   n8n accepts an event and then crashes, the message stays "on its way".

## When the board grows

- **Lists stop at 100 rows.** The screens need pages. The daily reminder also
  handles 100 late loans at most, starting with the oldest.
- **Days are in UTC.** A neighborhood should have its own time zone, or "today"
  is wrong for part of the day.
- **One board for everyone.** Several neighborhoods would each need their own.

## Good to have

- An audit log of what admins do.
- Rotation of the signing secrets without a cut: accept the old and the new one
  for a short time.
- Security headers, starting with a Content Security Policy that allows Clerk
  and Convex.
- An unsubscribe choice for messages that are not essential.
- Automatic deployment after a green CI, with a preview for each pull request.
