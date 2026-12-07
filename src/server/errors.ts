// Errores "esperables": el mensaje se puede enseñar al cliente tal cual.
// Cualquier otro error es un fallo nuestro y al cliente le llega uno genérico.
export class DomainError extends Error {
  constructor(
    public readonly code:
      | "not_found"
      | "out_of_stock"
      | "empty_cart"
      | "invalid"
      | "not_allowed"
      | "unauthorized"
      | "conflict"
      | "rate_limited",
    message: string,
  ) {
    super(message);
    this.name = "DomainError";
  }
}

export const GENERIC_ERROR = "Algo se ha torcido en el desván. Prueba otra vez en un momento.";

export function publicMessage(err: unknown): string {
  return err instanceof DomainError ? err.message : GENERIC_ERROR;
}

export function httpStatusFor(err: unknown): number {
  if (!(err instanceof DomainError)) return 500;
  switch (err.code) {
    case "not_found":
      return 404;
    case "rate_limited":
      return 429;
    case "not_allowed":
      return 403;
    case "unauthorized":
      return 401;
    case "out_of_stock":
    case "empty_cart":
    case "conflict":
      return 409;
    default:
      return 400;
  }
}
