// lib/actions/resources.ts
"use server";

import {
  NewResourceParams,
  insertResourceSchema,
  resources,
} from "@/lib/db/schema/resources";
import { db } from "@/lib/db";
import { and, desc, eq, ilike, sql } from "drizzle-orm";

export type ResourceFilters = {
  kind?: string;
  namespace?: string;
  isActive?: boolean;
  search?: string;
  limit?: number;
  offset?: number;
};

export type UpdateResourceParams = Partial<NewResourceParams>;

type DbClient = typeof db;
type TxClient = Parameters<Parameters<typeof db.transaction>[0]>[0];
type DbOrTxClient = DbClient | TxClient;

const getClient = (client?: DbOrTxClient) => (client as DbOrTxClient | undefined) ?? db;

/**
 * Create a new resource row with metadata.
 */
export async function createResource(
  input: NewResourceParams,
  client?: DbOrTxClient
): Promise<string> {
  const c = getClient(client);
  const data = insertResourceSchema.parse(input);
  const [resource] = await c.insert(resources).values(data).returning();
  console.log("[resources] created resource", { id: resource.id, kind: resource.kind, namespace: resource.namespace });
  return resource.id;
}

/**
 * Partially update a resource by ID.
 */
export async function updateResource(
  id: string,
  input: UpdateResourceParams,
  opts: { client?: DbOrTxClient } = {}
): Promise<void> {
  const c = getClient(opts.client);
  const parsed = insertResourceSchema.partial().parse(input);
  if (Object.keys(parsed).length === 0) {
    return;
  }

  await c
    .update(resources)
    .set({
      ...parsed,
      updatedAt: sql`now()`,
    })
    .where(eq(resources.id, id));

  console.log("[resources] updated resource", { id, fields: Object.keys(parsed) });
}

/**
 * Fetch a single resource by ID.
 */
export async function getResource(id: string, client?: DbOrTxClient) {
  const rows = await getClient(client)
    .select()
    .from(resources)
    .where(eq(resources.id, id))
    .limit(1);

  return rows[0] || null;
}

/**
 * Delete a resource by ID (related embeddings cascade delete via FK).
 */
export async function deleteResource(id: string, client?: DbOrTxClient): Promise<void> {
  await getClient(client).delete(resources).where(eq(resources.id, id));
  console.log("[resources] deleted resource", { id });
}

/**
 * List resources with optional filtering by kind, namespace, active status, or title search.
 */
export async function listResources(filters: ResourceFilters = {}) {
  const {
    kind,
    namespace,
    isActive,
    search,
    limit = 50,
    offset = 0,
  } = filters;

  const conditions = [];

  if (kind) {
    conditions.push(eq(resources.kind, kind));
  }

  if (namespace) {
    conditions.push(eq(resources.namespace, namespace));
  }

  if (typeof isActive === "boolean") {
    conditions.push(eq(resources.isActive, isActive));
  }

  if (search && search.trim()) {
    conditions.push(ilike(resources.title, `%${search.trim()}%`));
  }

  const whereClause = conditions.length ? and(...conditions) : undefined;

  if (whereClause) {
    const rows = await db
      .select()
      .from(resources)
      .where(whereClause)
      .orderBy(desc(resources.updatedAt))
      .limit(limit)
      .offset(offset);

    return rows;
  }

  const rows = await db
    .select()
    .from(resources)
    .orderBy(desc(resources.updatedAt))
    .limit(limit)
    .offset(offset);

  return rows;
}