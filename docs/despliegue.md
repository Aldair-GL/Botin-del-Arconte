# Desplegar en Neon y Vercel

Todo cabe en los planes gratuitos. Ninguna clave pasa por el repositorio: las que se generan en tu ordenador se quedan en `.env.local` (que está en `.gitignore`) o se pegan directamente en el panel de Vercel.

## 1. Base de datos en Neon

1. Crea una cuenta en [neon.tech](https://neon.tech) y un proyecto nuevo. Región: Frankfurt (`eu-central-1`) si el público está en España. Luego, en Vercel, pondremos las funciones en la misma región (paso 3) para que cada consulta no cruce el Atlántico.
2. En **Connect**, copia la cadena de conexión del rol principal (la de *pooled connection*). Empieza por `postgresql://`.
3. Pégala en tu `.env.local`, en tu ordenador:

   ```
   DATABASE_URL=postgresql://...
   ```

4. Crea las tablas, carga el catálogo y crea el usuario de solo lectura del asistente:

   ```powershell
   npm run db:migrate
   npm run db:seed -- --remoto
   npm run db:assistant-role
   ```

   El último comando imprime una línea `DATABASE_URL_ASSISTANT=...`. Guárdala un momento (la vas a pegar en Vercel) y no la subas a ningún sitio. Si la pierdes, vuelve a ejecutar el comando: cambia la contraseña y te da otra.

   Por qué un script y no el panel de Neon: los roles que se crean desde el panel de Neon entran en `neon_superuser` y podrían leerlo todo. El que crea el script solo hereda de `assistant_ro`.

5. Cuando acabes, quita `DATABASE_URL` de tu `.env.local` si quieres volver a trabajar en local con PGlite.

## 2. Claves que se generan en tu ordenador

Cada una de estas es una cadena aleatoria. Genera dos, una para cada variable:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

- `TOKEN_SECRET`: firma los enlaces de baja del boletín. Obligatoria en producción.
- `RATE_LIMIT_SALT`: sal para guardar las IPs como hash en los límites de peticiones.

Y la del panel:

```powershell
npm run admin:hash
```

Te pide la contraseña sin mostrarla y te da la línea `ADMIN_PASSWORD_HASH=...`.

## 3. El proyecto en Vercel

1. Sube el repositorio a GitHub.
2. En [vercel.com](https://vercel.com), **Add New → Project** e importa el repositorio. Vercel detecta Next.js solo; no hay que cambiar nada del build.
3. Antes de darle a **Deploy**, abre **Environment Variables** y añade:

   | Variable | Valor |
   | --- | --- |
   | `DATABASE_URL` | la cadena de Neon del paso 1 |
   | `DATABASE_URL_ASSISTANT` | la que imprimió `db:assistant-role` |
   | `TOKEN_SECRET` | una de las cadenas aleatorias |
   | `RATE_LIMIT_SALT` | la otra |
   | `ADMIN_EMAIL` | tu correo para entrar al panel |
   | `ADMIN_PASSWORD_HASH` | la línea de `admin:hash` (solo el valor) |
   | `NEXT_PUBLIC_SITE_URL` | de momento `https://<nombre-del-proyecto>.vercel.app` |

   Opcionales:

   | Variable | Para qué |
   | --- | --- |
   | `AI_PROVIDER` y `GEMINI_API_KEY` (o `GROQ_API_KEY`) | el asistente con IA; sin ellas funciona en modo guiado |
   | `AI_MODEL` | cambiar el modelo por defecto |
   | `RESEND_API_KEY` y `EMAIL_FROM` | que los correos salgan de verdad; sin ellas se simulan |

   Déjalas marcadas para *Production*, *Preview* y *Development*. El build también las necesita: las fichas de producto se generan durante el build leyendo la base de datos.

4. **Deploy.**
5. Ya con el proyecto creado, dos retoques y un **Redeploy** (Deployments → … → Redeploy):
   - **Settings → Functions → Function Region**: Frankfurt (`fra1`), la misma región que Neon.
   - Si la URL final no es la que pusiste en `NEXT_PUBLIC_SITE_URL`, corrígela: se usa en los enlaces de los correos, el sitemap y los datos estructurados.

## 4. Comprobar que todo va

- La portada carga y el catálogo tiene productos.
- Haz un pedido de prueba: el correo sale como «simulado» en `/admin/boletin` si no configuraste Resend.
- Entra en `/admin` con tu correo y tu contraseña.
- Abre el chat y pregunta por algo del catálogo.
- En las cabeceras de la respuesta (herramientas del navegador → Red) aparecen `Content-Security-Policy` y `Strict-Transport-Security`.

## Si algo falla

- **El build falla conectando a la base de datos**: falta `DATABASE_URL` en las variables de Vercel o no está marcada para el entorno que se está construyendo.
- **«Falta TOKEN_SECRET»** en los registros: añádela y vuelve a desplegar.
- **El panel dice que está cerrado**: falta `ADMIN_EMAIL` o `ADMIN_PASSWORD_HASH`, o el hash no se copió entero.
- **El asistente contesta siempre en modo sencillo** con clave puesta: mira los registros de la función; un `HTTP 429` es la cuota gratuita del proveedor y un `HTTP 404`, un nombre de modelo que ya no existe (cámbialo con `AI_MODEL`).
- **Neon tarda en la primera visita**: el plan gratuito duerme la base de datos a los 5 minutos sin uso y despertarla lleva un segundo o dos.
