// Genera el valor de ADMIN_PASSWORD_HASH sin que la contraseña quede en ningún sitio:
// se escribe a ciegas en la terminal (no sale en pantalla ni en el historial).
//
//   npm run admin:hash
//
// Sale en base64 porque Next expande los "$" de .env.local y un hash Argon2 está lleno de ellos.
import { hash } from "@node-rs/argon2";

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    const { stdin, stdout } = process;
    stdout.write(question);
    if (!stdin.isTTY) {
      // también vale con una tubería: echo ... | npm run admin:hash
      let data = "";
      stdin.on("data", (c) => (data += c));
      stdin.on("end", () => resolve(data.replace(/\r?\n$/, "")));
      return;
    }
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (ch: string) => {
      if (ch === "\r" || ch === "\n") {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off("data", onData);
        stdout.write("\n");
        resolve(value);
      } else if (ch === "\u0003") {
        process.exit(130); // Ctrl+C
      } else if (ch === "\u007f" || ch === "\b") {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const password = await askHidden("Contraseña del panel (no se verá al escribir): ");
  if (password.length < 12) {
    console.error("Mínimo 12 caracteres para el admin.");
    process.exit(1);
  }
  if (process.stdin.isTTY) {
    const again = await askHidden("Otra vez: ");
    if (again !== password) {
      console.error("No coinciden.");
      process.exit(1);
    }
  }
  const encoded = Buffer.from(await hash(password, { memoryCost: 19_456, timeCost: 2, parallelism: 1 })).toString("base64");
  console.log("\nCopia esta línea en .env.local (y el valor, sin el nombre, en Vercel):\n");
  console.log(`ADMIN_PASSWORD_HASH=${encoded}\n`);
}

main();
