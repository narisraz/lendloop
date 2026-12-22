import type { HttpRouter } from "convex/server";
import { internal } from "../../../../convex/_generated/api";
import { httpAction, env } from "../../../../convex/_generated/server";
import { verify } from "../infrastructure/signature";

/** Returns the raw body, or null when the signature does not hold. */
async function signedBody(request: Request): Promise<string | null> {
  const body = await request.text();
  const valid = await verify(
    env.N8N_TO_CONVEX_SECRET ?? "",
    request.headers.get("x-lendloop-timestamp"),
    request.headers.get("x-lendloop-signature"),
    body,
    Date.now(),
  );
  return valid ? body : null;
}

const denied = () =>
  Response.json({ error: "Invalid signature" }, { status: 401 });

/** The two calls n8n makes back, both signed. */
export function addN8nRoutes(http: HttpRouter): void {
  http.route({
    path: "/n8n/overdue",
    method: "POST",
    handler: httpAction(async (ctx, request) => {
      if ((await signedBody(request)) === null) return denied();
      const reminders = await ctx.runMutation(
        internal.notifications.claimOverdue,
        {},
      );
      return Response.json({ reminders });
    }),
  });

  http.route({
    path: "/n8n/confirm",
    method: "POST",
    handler: httpAction(async (ctx, request) => {
      const body = await signedBody(request);
      if (body === null) return denied();
      let data: { key?: unknown; status?: unknown } | null;
      try {
        data = JSON.parse(body);
      } catch {
        data = null;
      }
      const key = data?.key;
      const status = data?.status;
      if (
        typeof key !== "string" ||
        (status !== "sent" && status !== "failed")
      ) {
        return Response.json({ error: "Invalid body" }, { status: 400 });
      }
      const found = await ctx.runMutation(internal.notifications.confirm, {
        key,
        status,
      });
      return found
        ? Response.json({ ok: true })
        : Response.json({ error: "Unknown key" }, { status: 404 });
    }),
  });
}
