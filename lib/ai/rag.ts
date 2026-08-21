// lib/ai/rag.ts

import { db } from "@/lib/db";
import { and, desc, eq, gt, sql, cosineDistance } from "drizzle-orm";
import { embeddings as embeddingsTable } from "@/lib/db/schema/embeddings";
import { resources as resourcesTable } from "@/lib/db/schema/resources";

const RAG_INSTRUCTION_CACHE_TTL_MS = 10 * 60 * 1000;
const ragInstructionCache = new Map<
  string,
  { expiresAt: number; value: { resourceId: string; text: string } | null }
>();

/**
 * Retrieve instruction chunks by kind and namespace, stitched in chunkIndex order.
 * Selects the latest active instruction resource (or a pinned version).
 */
export async function ragFetchInstructionChunks(
  {
    namespace,
    version,
    limit = 200,
    kind = "instruction",
  }: { namespace: string; version?: string; limit?: number; kind?: string }
): Promise<{ resourceId: string; text: string } | null> {
  const cacheKey = `${kind || "instruction"}:${namespace}:${version || "(latest)"}:${limit}`;
  const cached = ragInstructionCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    console.log("[rag] fetch-instruction-chunks cache-hit", {
      namespace,
      version: version || "(latest)",
      limit,
      kind: kind || "(default)",
      found: Boolean(cached.value),
    });
    return cached.value;
  }

  console.log("[rag] fetch-instruction-chunks query", {
    namespace,
    version: version || "(latest)",
    limit,
    kind: kind || "(default)",
  });

  const rows = await db
    .select({
      id: resourcesTable.id,
    })
    .from(resourcesTable)
    .where(
      and(
        eq(resourcesTable.kind, kind || "instruction"),
        eq(resourcesTable.isActive, true),
        eq(resourcesTable.namespace, namespace),
        ...(version ? [eq(resourcesTable.version, version)] : [])
      )
    )
    .orderBy(desc(resourcesTable.updatedAt))
    .limit(1);

  const target = rows[0];
  if (!target) {
    ragInstructionCache.set(cacheKey, {
      expiresAt: Date.now() + RAG_INSTRUCTION_CACHE_TTL_MS,
      value: null,
    });
    return null;
  }

  const chunks = await db
    .select({
      content: embeddingsTable.content,
      idx: embeddingsTable.chunkIndex,
    })
    .from(embeddingsTable)
    .where(eq(embeddingsTable.resourceId, target.id))
    .orderBy(embeddingsTable.chunkIndex)
    .limit(limit);

  const text = chunks
    .map((c) => (c.content || "").trim())
    .filter(Boolean)
    .join("\n\n")
    .trim();

  console.log("[rag] fetch-instruction-chunks stitched", {
    resourceId: target.id,
    chunkCount: chunks.length,
    charCount: text.length,
  });

  const value = { resourceId: target.id, text };
  ragInstructionCache.set(cacheKey, {
    expiresAt: Date.now() + RAG_INSTRUCTION_CACHE_TTL_MS,
    value,
  });
  return value;
}

/**
 * General semantic similarity recall with metadata filters.
 */
export async function ragSearch(
  embeddingVec: number[],
  {
    kind,
    namespace,
    minSim = 0.5,
    limit = 12,
  }: { kind?: string; namespace?: string; minSim?: number; limit?: number }
) {
  console.log("[rag] search start", {
    kind: kind || "(any)",
    namespace: namespace || "(any)",
    minSim,
    limit,
  });

  const vectorLiteral = `'[${embeddingVec.join(",")}]'`;
  const sim = sql<number>`
    1 - (${cosineDistance(
      embeddingsTable.embedding,
      sql.raw(`${vectorLiteral}::vector`) as unknown as any
    )})
  `;

  const where = and(
    gt(sim, minSim),
    ...(kind ? [eq(embeddingsTable.kind, kind)] : []),
    ...(namespace ? [eq(embeddingsTable.namespace, namespace)] : [])
  );

  let primaryRows: Array<{ resourceId: string | null; content: string; similarity: number }> | null = null;

  try {
    const rows = await db
      .select({
        resourceId: embeddingsTable.resourceId,
        content: embeddingsTable.content,
        similarity: sim,
      })
      .from(embeddingsTable)
      .where(where)
      .orderBy((t) => desc(t.similarity))
      .limit(limit);

    console.log("[rag] db query completed", {
      count: rows.length,
      kind: kind || "(any)",
      namespace: namespace || "(any)",
    });

    primaryRows = rows;
  } catch (err) {
    console.error("[rag] db query failed, using in-memory fallback", {
      error: (err as Error)?.message,
      kind,
      namespace,
    });
  }

  if (primaryRows && primaryRows.length > 0) {
    return primaryRows;
  }

  // Fallback: load candidate set and compute cosine distance in memory
  const filters = [
    ...(kind ? [eq(embeddingsTable.kind, kind)] : []),
    ...(namespace ? [eq(embeddingsTable.namespace, namespace)] : []),
  ];
  const baseWhere = filters.length ? and(...filters) : undefined;

  const candidateQueryBase = db
    .select({
      resourceId: embeddingsTable.resourceId,
      content: embeddingsTable.content,
      embedding: embeddingsTable.embedding,
    })
    .from(embeddingsTable);

  const candidates = await (baseWhere
    ? candidateQueryBase.where(baseWhere)
    : candidateQueryBase
  ).limit(Math.max(limit * 20, 200));

  const dotProduct = (a: number[], b: number[]) => {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += (a[i] || 0) * (b[i] || 0);
    return sum;
  };
  const magnitude = (a: number[]) => {
    let sum = 0;
    for (let i = 0; i < a.length; i++) sum += (a[i] || 0) * (a[i] || 0);
    return Math.sqrt(sum);
  };
  const cosine = (a: number[], b: number[]) => {
    const magA = magnitude(a);
    const magB = magnitude(b);
    return magA && magB ? dotProduct(a, b) / (magA * magB) : 0;
  };

  const scored = candidates
    .map((row) => {
      const vec = Array.isArray(row.embedding) ? (row.embedding as number[]) : [];
      return {
        resourceId: row.resourceId,
        content: row.content,
        similarity: cosine(vec, embeddingVec),
      };
    })
    .filter((r) => r.similarity > minSim)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);

  console.log("[rag] fallback calculation completed", {
    count: scored.length,
    kind: kind || "(any)",
    namespace: namespace || "(any)",
  });
  return scored;
}