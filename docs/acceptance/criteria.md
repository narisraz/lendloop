# Stories and acceptance criteria

Each criterion has an id, `<story>-<number>`. A test that proves a criterion
carries its tag in its title (`@E2.1-1`), at whatever level it runs. A criterion
says one thing, so a tag proves one thing.

Source: **[brief]** is asked for by the assignment, **[choice]** is a rule we
added because the brief left it open.

## E1 · Visitors

### E1.1 · See what neighbors lend

As a visitor, I want to see the tools on offer, so that I know whether signing up is worth it.

- `E1.1-1` [brief] The public page shows the name LendLoop, a short tagline, and the listed tools.
- `E1.1-2` [brief] A visitor receives only the name and category of each tool: no owner, description or id leaves the server.
- `E1.1-3` [brief] "Sign in to lend or borrow" opens the Clerk sign-in.
- `E1.1-4` [brief] A visitor who opens a signed-in page is sent to sign in.
- `E1.1-5` [brief] Every other Convex function refuses a caller who is not signed in.

## E2 · Lenders

### E2.1 · List a tool

As a neighbor, I want to list a tool, so that others can borrow it.

- `E2.1-1` [brief] A signed-in user lists a tool with a name, category, condition and short description, and finds it in "My listings".
- `E2.1-2` [choice] A name outside 2 to 60 characters, or a description over 300, is refused with a clear message.

### E2.2 · Manage my listings

As a lender, I want to edit and delete my listings, so that the board stays right.

- `E2.2-1` [brief] The owner edits their listing.
- `E2.2-2` [brief] The owner deletes their listing, and it leaves the board.
- `E2.2-3` [brief] A user cannot edit or delete someone else's listing.
- `E2.2-4` [choice] A tool with an approved loan cannot be deleted by its owner until that loan ends.
- `E2.2-5` [choice] Deleting a tool declines its pending requests.

### E2.3 · Answer requests

As a lender, I want to approve or decline requests, so that I decide who borrows my tools.

- `E2.3-1` [brief] The owner sees the requests on their tools in "Incoming requests", and no one else's.
- `E2.3-2` [brief] The owner approves a pending request.
- `E2.3-3` [brief] The owner declines a pending request.
- `E2.3-4` [brief] Nobody but the owner, the borrower included, can approve or decline.
- `E2.3-5` [choice] A request that was already answered cannot be answered again.
- `E2.3-6` [choice] A tool is never lent twice on the same day: an overlapping approval is refused.
- `E2.3-7` [choice] Approving a request declines the other pending requests for the same days.

### E2.4 · Get my tool back

As a lender, I want to mark a loan as returned, so that my tool is available again.

- `E2.4-1` [brief] The owner marks a loan as returned, and the tool becomes available.
- `E2.4-2` [choice] The borrower cannot mark the loan as returned.
- `E2.4-3` [choice] A tool that is not back stays unavailable after its due date.

## E3 · Borrowers

### E3.1 · Find a tool

As a neighbor, I want to browse the tools, so that I find one that is free.

- `E3.1-1` [brief] Every tool shows whether it is available, or when it is due back.
- `E3.1-2` [brief] The list can be filtered by category.

### E3.2 · Ask to borrow

As a neighbor, I want to ask for a tool on given dates, so that I can plan my work.

- `E3.2-1` [brief] A user asks for a tool with a start and an end date, and sees the request in "My requests".
- `E3.2-2` [choice] An end before the start, a start in the past, or a date that does not exist is refused.
- `E3.2-3` [choice] A user cannot borrow their own tool.
- `E3.2-4` [choice] Dates that overlap an approved loan are refused.
- `E3.2-5` [choice] A user cannot ask twice for the same tool on overlapping dates.

### E3.3 · Follow my requests

As a borrower, I want to follow my requests, so that I know what to expect.

- `E3.3-1` [brief] "My requests" shows the borrower's own requests with their status, and no one else's.
- `E3.3-2` [choice] The borrower cancels a request that is pending, or approved but not started.

## E4 · Admins

### E4.1 · Look after the board

As an admin, I want to oversee the board, so that neighbors can trust it.

- `E4.1-1` [brief] An admin removes any listing.
- `E4.1-2` [brief] An admin sees every loan.
- `E4.1-3` [brief] An admin marks a lender as "Trusted Lender", and the badge shows on their tools.
- `E4.1-4` [brief] A user who is not an admin is refused all three, by the server.
- `E4.1-5` [choice] No function open to the app can make someone an admin.

## E5 · Automation

### E5.1 · Tell the right person

As a neighbor, I want to hear about my requests, so that I do not have to check the app.

- `E5.1-1` [brief] A new request notifies the lender.
- `E5.1-2` [brief] An approved, declined or returned loan notifies the borrower, and a cancelled one notifies the lender.
- `E5.1-3` [brief] The message to n8n holds only the event key and type, the tool, the dates, and the recipient's name and email.
- `E5.1-4` [brief] Convex signs each message, and n8n refuses a message whose signature is wrong.
- `E5.1-5` [brief] A failed delivery is retried with growing delays, then shown as failed.

### E5.2 · Remind late borrowers

As a lender, I want late borrowers to be reminded, so that I do not have to chase them.

- `E5.2-1` [brief] The daily workflow gets the loans past their due date that are not returned, and only those.
- `E5.2-2` [brief] Each late borrower gets one reminder a day, even when the workflow runs twice.
- `E5.2-3` [brief] The status of the reminder is written back to Convex, and repeating the write changes nothing.
- `E5.2-4` [brief] Convex refuses a call from n8n that is unsigned, badly signed, or older than five minutes.

### E5.3 · See what the automation did

As a lender or borrower, I want to see the automation on a loan, so that I know who was told what.

- `E5.3-1` [brief, bonus] Each loan shows its recent automation activity, failures included.
- `E5.3-2` [brief] A failed n8n run triggers the error workflow, which leaves a visible record.

## Known gaps

What a story asks for and the code does not do yet. Each gap gets an id,
`GAP-<n>`, and a test marked as expected to fail. None so far.
