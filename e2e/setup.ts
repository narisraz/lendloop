import { clerkSetup } from "@clerk/testing/playwright";
import { createClerkClient } from "@clerk/nextjs/server";
import { PEOPLE } from "./people";

export default async function setup() {
  const key = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  // These tests create accounts: never let them near real users.
  if (!key?.startsWith("pk_test_")) {
    throw new Error("The end-to-end tests need the keys of a Clerk test app.");
  }
  await clerkSetup({ publishableKey: key });
  const { users } = createClerkClient({
    secretKey: process.env.CLERK_SECRET_KEY,
  });
  for (const [firstName, email] of Object.entries(PEOPLE)) {
    const found = await users.getUserList({ emailAddress: [email] });
    if (found.totalCount === 0) {
      await users.createUser({
        firstName,
        emailAddress: [email],
        skipPasswordRequirement: true,
      });
    }
  }
}
