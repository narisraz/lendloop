import { defineSchema } from "convex/server";
import { catalogTables } from "../src/contexts/catalog/infrastructure/catalog.tables";
import { lendingTables } from "../src/contexts/lending/infrastructure/lending.tables";
import { membersTables } from "../src/contexts/members/infrastructure/members.tables";
import { notificationsTables } from "../src/contexts/notifications/infrastructure/notifications.tables";

export default defineSchema({
  ...membersTables,
  ...catalogTables,
  ...lendingTables,
  ...notificationsTables,
});
