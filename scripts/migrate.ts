import { mkdirSync } from "node:fs";
import { connect, resolveDatabaseUrl } from "../src/server/db/connect";

async function main() {
  const url = resolveDatabaseUrl();
  if (url.startsWith("pglite:") && url !== "pglite:memory") {
    mkdirSync(url.slice("pglite:".length), { recursive: true });
  }

  const { db, close, kind } = await connect(url);
  const { migrate } =
    kind === "pglite"
      ? await import("drizzle-orm/pglite/migrator")
      : await import("drizzle-orm/neon-serverless/migrator");

  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- los dos migradores esperan su propio tipo de db
  await migrate(db as any, { migrationsFolder: "./drizzle" });
  console.log(`Migraciones aplicadas (${kind}).`);
  await close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
