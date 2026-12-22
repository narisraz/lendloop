import { clerkMiddleware } from "@clerk/nextjs/server";

// Makes the session readable. app/(app)/layout.tsx sends visitors to sign in,
// and Convex checks the caller of every function.
export default clerkMiddleware({ signInUrl: "/sign-in" });

export const config = {
  matcher: [
    // Everything except Next.js internals and static files.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
  ],
};
