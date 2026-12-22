import type { ReactNode } from "react";
import { Nav } from "@/components/Nav";
import { Session } from "@/components/Session";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <Session>
      <Nav />
      <main className="page">{children}</main>
    </Session>
  );
}
