import { describe, expect, it } from "vitest";
import { confirmLinkExpired, subscribeStep } from "@/server/services/newsletter-rules";
import { signId, verifySignedId } from "@/server/security/tokens";

const now = new Date("2026-12-07T12:00:00Z");
const minutesAgo = (m: number) => new Date(now.getTime() - m * 60_000);

describe("subscribeStep", () => {
  it("crea si no existe y no hace nada si ya está confirmado", () => {
    expect(subscribeStep(null, now)).toBe("create");
    expect(subscribeStep({ status: "confirmed", confirmSentAt: minutesAgo(9999) }, now)).toBe("nothing");
  });

  it("no reenvía la confirmación dos veces seguidas", () => {
    expect(subscribeStep({ status: "pending", confirmSentAt: minutesAgo(1) }, now)).toBe("nothing");
    expect(subscribeStep({ status: "pending", confirmSentAt: minutesAgo(10) }, now)).toBe("send_again");
  });

  it("quien se dio de baja puede volver", () => {
    expect(subscribeStep({ status: "unsubscribed", confirmSentAt: null }, now)).toBe("send_again");
  });
});

describe("confirmLinkExpired", () => {
  it("el enlace dura 48 horas", () => {
    expect(confirmLinkExpired(minutesAgo(47 * 60), now)).toBe(false);
    expect(confirmLinkExpired(minutesAgo(49 * 60), now)).toBe(true);
    expect(confirmLinkExpired(null, now)).toBe(true);
  });
});

describe("enlaces firmados", () => {
  const secret = "x".repeat(32);

  it("la firma se comprueba y no se puede cambiar el id", () => {
    const signed = signId("baja", 42, secret);
    expect(verifySignedId("baja", signed, secret)).toBe(42);
    expect(verifySignedId("baja", signed.replace(/^42/, "43"), secret)).toBeNull();
  });

  it("no vale con otra clave ni para otro propósito", () => {
    const signed = signId("baja", 7, secret);
    expect(verifySignedId("baja", signed, "y".repeat(32))).toBeNull();
    expect(verifySignedId("otra-cosa", signed, secret)).toBeNull();
    expect(verifySignedId("baja", "7.basura", secret)).toBeNull();
  });
});
