import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { urlsTable } from "./urls";

export const clicksTable = pgTable("clicks", {
  id: serial("id").primaryKey(),
  urlId: integer("url_id").notNull().references(() => urlsTable.id, { onDelete: "cascade" }),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  referrer: text("referrer"),
  country: text("country"),
  device: text("device"), // mobile | desktop | tablet | other
  clickedAt: timestamp("clicked_at").notNull().defaultNow(),
});

export type Click = typeof clicksTable.$inferSelect;
