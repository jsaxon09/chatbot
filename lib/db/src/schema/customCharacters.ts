import { pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const customCharacters = pgTable("custom_characters", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull().default(""),
  personality: text("personality").notNull(),
  avatarEmoji: text("avatar_emoji").notNull().default("🧙"),
  accentColor: text("accent_color").notNull().default("#9B59B6"),
  scenario: text("scenario").notNull().default(""),
  greeting: text("greeting").notNull().default("Hello..."),
  physicalDescription: text("physical_description").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export type CustomCharacter = typeof customCharacters.$inferSelect;
export type InsertCustomCharacter = typeof customCharacters.$inferInsert;
