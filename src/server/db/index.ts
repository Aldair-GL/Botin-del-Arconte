import "server-only";
import { connect, type Db } from "./connect";

// Una sola conexión por proceso. En desarrollo el recargado en caliente
// reevalúa el módulo, así que la guardo en globalThis.
const globalForDb = globalThis as unknown as { __db?: Promise<Db> };

export function getDb(): Promise<Db> {
  globalForDb.__db ??= connect().then((c) => c.db);
  return globalForDb.__db;
}

export type { Db };
