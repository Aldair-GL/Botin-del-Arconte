import { describe, expect, it } from "vitest";
import { canTransitionReservation, customerCanCancelReservation, pickArrival } from "@/server/services/reservation-rules";

const batches = [
  { fromLocationId: 7, expectedOn: "2026-12-30", quantity: 5 },
  { fromLocationId: 4, expectedOn: "2026-12-15", quantity: 3 },
];

describe("pickArrival", () => {
  it("promete la fecha del envío donde cae la última unidad", () => {
    expect(pickArrival(batches, 0, 2)).toEqual({ fromLocationId: 4, expectedOn: "2026-12-15" });
    // 3 ya apartadas: el primer envío está lleno, toca esperar al segundo
    expect(pickArrival(batches, 3, 1)).toEqual({ fromLocationId: 7, expectedOn: "2026-12-30" });
    // una reserva que se reparte entre los dos envíos se promete con el más tardío
    expect(pickArrival(batches, 2, 2)).toEqual({ fromLocationId: 7, expectedOn: "2026-12-30" });
  });

  it("devuelve null si no queda nada que apartar", () => {
    expect(pickArrival(batches, 7, 2)).toBeNull();
    expect(pickArrival([], 0, 1)).toBeNull();
  });

  it("no acepta cantidades raras", () => {
    expect(() => pickArrival(batches, 0, 0)).toThrow();
    expect(() => pickArrival(batches, 0, 1.5)).toThrow();
  });
});

describe("estados de la reserva", () => {
  it("se cancela mientras está apartada o lista, nunca después", () => {
    expect(customerCanCancelReservation("active")).toBe(true);
    expect(customerCanCancelReservation("ready")).toBe(true);
    expect(customerCanCancelReservation("completed")).toBe(false);
    expect(customerCanCancelReservation("expired")).toBe(false);
  });

  it("una cancelada no resucita", () => {
    expect(canTransitionReservation("cancelled", "active")).toBe(false);
    expect(canTransitionReservation("active", "completed")).toBe(false);
  });
});
