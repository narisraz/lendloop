import type { ReactNode } from "react";
import type { Category } from "@/lib/format";

const SHAPES: Record<Category, ReactNode> = {
  power_tools: (
    <>
      <path className="body" d="M14 26h50v24H46l5 36H28l4-36H14z" />
      <path className="accent" d="M64 32h9v12h-9zM73 36h20v4H73z" />
    </>
  ),
  garden: (
    <>
      <path
        className="body"
        d="M32 56h36v18c0 12-10 18-18 22-8-4-18-10-18-22z"
      />
      <path className="accent" d="M46 16h8v40h-8zM34 6h32v10H34z" />
    </>
  ),
  kitchen: (
    <>
      <path className="body" d="M18 18h58c10 0 10 22 0 22H40v36h40v12H18z" />
      <path className="accent" d="M50 48h34c0 14-6 22-17 22S50 62 50 48z" />
    </>
  ),
  camping: (
    <>
      <path className="body" d="M50 16 94 84H64L50 52 36 84H6z" />
      <path className="accent" d="M50 52 64 84H36z" />
    </>
  ),
  home_repair: (
    <>
      <path
        className="body"
        d="M38 34 96 52v10l-6 5-6-5-6 5-6-5-6 5-6-5-6 5-6-5-6 5-4-4z"
      />
      <path
        className="accent"
        fillRule="evenodd"
        d="M6 30h34v36H12zM16 40v14h14V40z"
      />
    </>
  ),
  other: (
    <>
      <path className="body" d="M10 40h80v44H10zM34 22h32v18h-8V30H42v10h-8z" />
      <path className="accent" d="M42 54h16v14H42z" />
    </>
  ),
};

/** A tool that is out leaves only its outline on the board. */
export function ToolPicture({
  category,
  out = false,
}: {
  category: Category;
  out?: boolean;
}) {
  return (
    <div className={out ? "picture out" : "picture"}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {SHAPES[category]}
      </svg>
    </div>
  );
}
