// lib/db/schema/embeddings.ts
import { nanoid } from "@/lib/utils";
import { index, pgTable, text, varchar, vector, integer } from "drizzle-orm/pg-core";
import { createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { resources } from "./resources";

// Vector store backing retrieval and RAG search
export const embeddings = pgTable(
  "embeddings",
  {
    id: varchar("id", { length: 191 }).primaryKey().$defaultFn(() => nanoid()),
    resourceId: varchar("resource_id", { length: 191 }).references(() => resources.id, { onDelete: "cascade" }),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 1536 }).notNull(),

    detailType: varchar("detail_type", { length: 100 }).notNull().default("general"),
    source: varchar("source", { length: 100 }).notNull().default("unknown"),
    kind: varchar("kind", { length: 50 }).default("general"),
    namespace: varchar("namespace", { length: 100 }),
    chunkIndex: integer("chunk_index"),
  },
  (table) => ({
    embeddingIndex: index("embeddingIndex").using("hnsw", table.embedding.op("vector_cosine_ops")),
    byResourceChunk: index("embeddings_resource_chunk_idx").on(table.resourceId, table.chunkIndex),
    byKindNamespace: index("embeddings_kind_namespace_idx").on(table.kind, table.namespace),
  })
);

export const insertEmbeddingSchema = createSelectSchema(embeddings)
  .omit({
    id: true,
  });

export type NewEmbeddingParams = z.infer<typeof insertEmbeddingSchema>;