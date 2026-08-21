// lib/db/schema/resources.ts

import { sql } from "drizzle-orm";
import { text, varchar, timestamp, pgTable, boolean } from "drizzle-orm/pg-core";
import { createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { nanoid } from "@/lib/utils";

// Parent table for any text/visual resource that can be embedded and retrieved.
// /api/chat/image seeds rows here, and
// retrieval helpers in /lib/ai/rag.ts read back kind/namespace for filtering.
export const resources = pgTable("resources", {
    id: varchar("id", { length: 191 }).primaryKey().$defaultFn(() => nanoid()),
    content: text("content").notNull(),

    // New metadata for classification / routing of RAG docs
    kind: varchar("kind", { length: 50 }).default("general"),          // 'instruction' | 'visual' | 'scene' | 'general' ...
    namespace: varchar("namespace", { length: 100 }),                   // e.g. 'dialogue', 'parlor', 'party', 'Scenario1'
    title: varchar("title", { length: 200 }),
    version: varchar("version", { length: 50 }).default("v1"),
    isActive: boolean("is_active").notNull().default(true),

    createdAt: timestamp("created_at").notNull().default(sql`now()`),
    updatedAt: timestamp("updated_at").notNull().default(sql`now()`),
});

// For simple updates/inserts of content; you can extend when using metadata endpoints
export const insertResourceSchema = createSelectSchema(resources)
    .extend({})
    .omit({
        id: true,
        createdAt: true,
        updatedAt: true,
    });

export type NewResourceParams = z.infer<typeof insertResourceSchema>;