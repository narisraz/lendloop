import { SignInButton } from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { fetchQuery } from "convex/nextjs";
import Link from "next/link";
import { ToolPicture } from "@/components/ToolPicture";
import { api } from "@convex/_generated/api";
import { CATEGORIES } from "@/lib/format";

export default async function PublicPage() {
  const [{ userId }, tools] = await Promise.all([
    auth(),
    fetchQuery(api.catalog.listPublic, {}),
  ]);
  return (
    <>
      <header className="bar">
        <span className="logo">LendLoop</span>
        {userId ? (
          <Link href="/tools" className="button">
            Open the board
          </Link>
        ) : (
          <SignInButton
            forceRedirectUrl="/tools"
            signUpForceRedirectUrl="/tools"
          >
            <button className="button">Sign in to lend or borrow</button>
          </SignInButton>
        )}
      </header>
      <main className="page">
        <h1>
          Borrow what you need. <br />
          Lend what you don’t.
        </h1>
        <p className="lead">
          The tool board for your neighborhood.{" "}
          {tools.length > 0
            ? "Here is what neighbors are lending."
            : "No tool is listed yet: be the first to lend one."}
        </p>
        <ul className="tools">
          {tools.map((tool, index) => (
            <li key={index}>
              <ToolPicture category={tool.category} />
              <h2>{tool.name}</h2>
              <p>{CATEGORIES[tool.category]}</p>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
