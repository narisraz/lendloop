import { auth } from "@clerk/nextjs/server";
import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";
import { Session } from "@/components/Session";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await auth.protect();
  return (
    <Session>
      <Nav />
      <main className="page">{children}</main>
    </Session>
  );
}
