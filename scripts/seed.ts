// OJO: vacía la base de datos antes de rellenarla. Contra una base remota hay que pasar --remoto a propósito.
import { mkdirSync } from "node:fs";
import { connect, resolveDatabaseUrl } from "../src/server/db/connect";
import { seedDb } from "./lib/seed-db";

async function main() {
  const url = resolveDatabaseUrl();
  const isLocal = url.startsWith("pglite:");
  if (!isLocal && !process.argv.includes("--remoto")) {
    console.error(
      "La base de datos no es la local. Si de verdad quieres vaciarla y rellenarla, usa: npm run db:seed -- --remoto",
    );
    process.exit(1);
  }
  if (isLocal && url !== "pglite:memory") mkdirSync(url.slice("pglite:".length), { recursive: true });

  const { db, close } = await connect(url);
  await seedDb(db);
  await close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
