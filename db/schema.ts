import { pgTable, serial, text, real, timestamp, index } from "drizzle-orm/pg-core";

export const scores = pgTable(
  "scores",
  {
    id: serial().primaryKey(),
    name: text().notNull(),
    examTitle: text("exam_title").notNull(),
    score: real().notNull(),
    quote: text().notNull().default(""),
    deleteToken: text("delete_token").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("scores_score_idx").on(t.score), index("scores_created_at_idx").on(t.createdAt)],
);
