// Crea (o renueva) el usuario con el que se conecta el asistente en producción.
// Es miembro de assistant_ro, que solo puede leer las vistas v_* (ver drizzle/0005_asistente.sql).
//
//   DATABASE_URL=<la de Neon> npm run db:assistant-role
//
// La contraseña se genera aquí y solo se imprime en tu terminal, dentro de la cadena de
// conexión. Cópiala a DATABASE_URL_ASSISTANT en Vercel. Volver a ejecutarlo la cambia.
import { randomBytes } from "node:crypto";
import { sql } from "drizzle-orm";
import { connect } from "../src/server/db/connect";

const ROLE = "botin_asistente";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url || url.startsWith("pglite:")) {
    console.error("Hace falta DATABASE_URL con la conexión de Neon (rol principal). En local no se usa.");
    process.exit(1);
  }

  // base64url: sin comillas ni caracteres raros, así se puede poner tal cual en SQL y en la URL
  const password = randomBytes(24).toString("base64url");
  const { db, close } = await connect(url);
  try {
    const existing = (await db.execute(sql`select 1 from pg_roles where rolname = ${ROLE}`)) as unknown as { rows: unknown[] };
    const verb = existing.rows.length > 0 ? "alter" : "create";
    // CREATE/ALTER ROLE no admite parámetros; el nombre es fijo y la contraseña es base64url
    await db.execute(sql.raw(`${verb} role ${ROLE} with login nocreatedb nocreaterole password '${password}'`));
    await db.execute(sql.raw(`grant assistant_ro to ${ROLE}`));
  } finally {
    await close();
  }

  const assistantUrl = new URL(url);
  assistantUrl.username = ROLE;
  assistantUrl.password = password;
  console.log(`\nUsuario ${ROLE} listo. Pega esta línea en Vercel como variable (no la guardes en el repo ni la pegues en un chat):\n`);
  console.log(`DATABASE_URL_ASSISTANT=${assistantUrl}\n`);
}

void main();
