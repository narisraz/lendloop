"use client";

import { UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useMe } from "./Session";

const LINKS = [
  ["/tools", "Tools"],
  ["/listings", "My listings"],
  ["/requests", "My requests"],
  ["/incoming", "Incoming requests"],
] as const;

export function Nav() {
  const me = useMe();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links =
    me.role === "admin" ? [...LINKS, ["/admin", "Admin"] as const] : LINKS;
  return (
    <header className="bar">
      <Link href="/tools" className="logo">
        LendLoop
      </Link>
      <button
        className="menu"
        aria-expanded={open}
        aria-controls="main-nav"
        onClick={() => setOpen(!open)}
      >
        Menu
      </button>
      <nav
        id="main-nav"
        aria-label="Main"
        className={open ? "open" : undefined}
      >
        {links.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            aria-current={path === href ? "page" : undefined}
            onClick={() => setOpen(false)}
          >
            {label}
          </Link>
        ))}
      </nav>
      <UserButton />
    </header>
  );
}
