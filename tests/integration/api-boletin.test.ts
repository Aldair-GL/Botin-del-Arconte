import { eq, sql } from "drizzle-orm";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { POST as subscribeApi } from "@/app/api/boletin/route";
import { POST as oneClickUnsubscribe } from "@/app/api/boletin/baja/[token]/route";
import { getDb } from "@/server/db";
import { newsletterSubscribers } from "@/server/db/schema/misc";
import { confirmSubscription } from "@/server/services/newsletter";
import { migrateDb } from "../../scripts/lib/migrate-db";

vi.mock("next/cache", () => ({
  io: async () => {},
  cacheLife: () => {},
  cacheTag: () => {},
  revalidateTag: () => {},
  updateTag: () => {},
}));

// el enlace solo viaja en el cuerpo del correo (en la base no se guarda), así que se captura aquí
const sent: { to: string; template: string; text: string; headers?: Record<string, string> }[] = [];
vi.mock("@/server/services/email", () => ({
  sendEmail: async (e: (typeof sent)[number]) => {
    sent.push(e);
    return "simulated";
  },
  emailIsSimulated: () => true,
}));

// el servicio filtra los intereses con las categorías: aquí basta con dos
vi.mock("@/server/services/catalog", () => ({
  getCategoryTree: async () => [{ slug: "cartas" }, { slug: "figuras" }],
}));

process.env.DATABASE_URL = "pglite:memory";

const BASE = "http://localhost:3000";
let ip = 0;
const post = (body: unknown) =>
  subscribeApi(
    new Request(BASE + "/api/boletin", {
      method: "POST",
      headers: { "content-type": "application/json", origin: BASE, "x-forwarded-for": `10.1.0.${++ip}` },
      body: JSON.stringify(body),
    }),
  );

const linkIn = (text: string, path: string) => new RegExp(`${path}/([A-Za-z0-9_.-]+)`).exec(text)?.[1] ?? "";

async function row(email: string) {
  const db = await getDb();
  const [r] = await db.select().from(newsletterSubscribers).where(eq(sql`lower(${newsletterSubscribers.email})`, email));
  return r;
}

beforeAll(async () => {
  await migrateDb(await getDb(), "pglite");
}, 60_000);

describe("boletín", () => {
  it("doble confirmación y baja con un clic", async () => {
    const res = await post({ email: "Lector@Example.test", interests: ["cartas", "inventada"] });
    expect(res.status).toBe(202);

    const pending = await row("lector@example.test");
    expect(pending.status).toBe("pending");
    expect(pending.interests).toEqual(["cartas"]); // lo que no existe se descarta

    const token = linkIn(sent.at(-1)!.text, "/boletin/confirmar");
    expect(pending.confirmTokenHash).not.toContain(token);
    await confirmSubscription(token);
    expect((await row("lector@example.test")).status).toBe("confirmed");

    // el enlace de confirmación es de un solo uso
    await expect(confirmSubscription(token)).rejects.toThrow();

    const welcome = sent.at(-1)!;
    expect(welcome.template).toBe("newsletter_welcome");
    expect(welcome.headers?.["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");

    const signed = linkIn(welcome.text, "/boletin/baja");
    const baja = await oneClickUnsubscribe(new Request(BASE + "/api/boletin/baja/" + signed, { method: "POST" }), {
      params: Promise.resolve({ token: signed }),
    });
    expect(baja.status).toBe(200);
    expect((await row("lector@example.test")).status).toBe("unsubscribed");
  });

  it("responde igual esté o no suscrito, y no reenvía en seguida", async () => {
    const first = await (await post({ email: "dos@example.test" })).json();
    const before = sent.length;
    const second = await (await post({ email: "dos@example.test" })).json();
    expect(second).toEqual(first);
    expect(sent.length).toBe(before); // dentro de los 5 minutos no sale otro correo
  });

  it("una firma inventada no da de baja a nadie", async () => {
    const res = await oneClickUnsubscribe(new Request(BASE + "/api/boletin/baja/1.x", { method: "POST" }), {
      params: Promise.resolve({ token: "1." + "A".repeat(32) }),
    });
    expect(res.status).toBe(404);
  });
});
