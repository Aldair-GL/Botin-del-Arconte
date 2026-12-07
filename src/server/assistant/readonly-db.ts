import "server-only";
import { sql } from "drizzle-orm";
import { io } from "next/cache";
import { getDb, type Db } from "@/server/db";
import { connect } from "@/server/db/connect";
import { env } from "@/server/env";
import type { Tx } from "@/server/repositories/orders";

const globalForDb = globalThis as unknown as { __assistantDb?: Promise<Db> };

async function assistantDb(): Promise<Db> {
  const url = env().DATABASE_URL_ASSISTANT;
  if (!url) return getDb();
  await io();
  globalForDb.__assistantDb ??= connect(url).then((c) => c.db);
  return globalForDb.__assistantDb;
}

// Todas las consultas de las herramientas pasan por aquí: transacción de solo lectura y con
// el rol assistant_ro, que solo puede leer las vistas v_*. Aunque una consulta estuviera mal
// escrita, no podría tocar ni leer las tablas con datos personales.
export async function readOnly<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  const db = await assistantDb();
  return db.transaction(async (tx) => {
    await tx.execute(sql`set transaction read only`);
    await tx.execute(sql`set local role assistant_ro`);
    return fn(tx);
  });
}
