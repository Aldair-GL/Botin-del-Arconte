// Datos personales en lo que escribe la gente.
//  - Al proveedor de IA no le llega ningún correo: se cambian por [correo-1], [correo-2]…
//    y las herramientas reciben esa marca y la traducen aquí, en el servidor.
//  - En la base de datos se guardan los mensajes ya limpios.

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
// 9 cifras o más seguidas (con espacios, puntos o guiones): teléfonos, DNI, tarjetas…
const LONG_NUMBER = /\+?\d(?:[\s.-]?\d){8,}/g;
// los tokens de acceso de pedidos y reservas (32 bytes en base64url)
const TOKEN = /[A-Za-z0-9_-]{43}/g;

export type Secrets = Map<string, string>;

export function redactForModel(text: string): { text: string; secrets: Secrets } {
  const secrets: Secrets = new Map();
  const byValue = new Map<string, string>();
  const clean = text
    .replace(TOKEN, "[enlace privado]")
    .replace(EMAIL, (email) => {
      const key = email.toLowerCase();
      let mark = byValue.get(key);
      if (!mark) {
        mark = `[correo-${byValue.size + 1}]`;
        byValue.set(key, mark);
        secrets.set(mark, key);
      }
      return mark;
    })
    .replace(LONG_NUMBER, "[número]");
  return { text: clean, secrets };
}

export function scrubForStorage(text: string): string {
  return text
    .replace(TOKEN, "[enlace privado]")
    .replace(EMAIL, "[correo]")
    .replace(/\[correo-\d+\]/g, "[correo]")
    .replace(LONG_NUMBER, "[número]");
}

// Para enseñar la respuesta: las marcas vuelven a ser el correo que escribió la persona.
export function restoreMarks(text: string, secrets: Secrets): string {
  return text.replace(/\[correo-\d+\]/g, (mark) => secrets.get(mark) ?? mark);
}
