/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as application_loans from "../application/loans.js";
import type * as application_ports from "../application/ports.js";
import type * as application_tools from "../application/tools.js";
import type * as domain_actor from "../domain/actor.js";
import type * as domain_errors from "../domain/errors.js";
import type * as domain_events from "../domain/events.js";
import type * as domain_loan from "../domain/loan.js";
import type * as domain_period from "../domain/period.js";
import type * as domain_tool from "../domain/tool.js";
import type * as http from "../http.js";
import type * as infrastructure_adapters from "../infrastructure/adapters.js";
import type * as infrastructure_auth from "../infrastructure/auth.js";
import type * as infrastructure_errors from "../infrastructure/errors.js";
import type * as infrastructure_signature from "../infrastructure/signature.js";
import type * as loans from "../loans.js";
import type * as notifications from "../notifications.js";
import type * as tools from "../tools.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  "application/loans": typeof application_loans;
  "application/ports": typeof application_ports;
  "application/tools": typeof application_tools;
  "domain/actor": typeof domain_actor;
  "domain/errors": typeof domain_errors;
  "domain/events": typeof domain_events;
  "domain/loan": typeof domain_loan;
  "domain/period": typeof domain_period;
  "domain/tool": typeof domain_tool;
  http: typeof http;
  "infrastructure/adapters": typeof infrastructure_adapters;
  "infrastructure/auth": typeof infrastructure_auth;
  "infrastructure/errors": typeof infrastructure_errors;
  "infrastructure/signature": typeof infrastructure_signature;
  loans: typeof loans;
  notifications: typeof notifications;
  tools: typeof tools;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
