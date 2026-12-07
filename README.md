# El Botín del Arconte

Tienda online de cultura friki que no vende nada: es un proyecto de portafolio. Cartas coleccionables, figuras, merchandising, videojuegos y juegos de mesa de universos inventados, con catálogo, carrito, pedidos, reservas, cuentas opcionales, panel de administración y un asistente que contesta con datos de la tienda.

> **Proyecto de demostración.** No se realizan ventas ni cobros reales. Todos los productos, personajes y universos son ficticios.

![Portada](docs/capturas/portada.png)

| Ficha de producto (tema oscuro) | Catálogo | En el móvil |
| --- | --- | --- |
| ![Ficha](docs/capturas/ficha-oscuro.png) | ![Catálogo](docs/capturas/catalogo.png) | ![Móvil](docs/capturas/movil.jpg) |

## Qué hace

- **Catálogo** con buscador en español que aguanta erratas (`tsvector` + `pg_trgm`), filtros combinables que viven en la URL y stock real por variante.
- **Carrito y pedidos sin cuenta.** El checkout es una simulación: no pide tarjeta. Cada pedido tiene un código y un enlace privado para seguirlo o cancelarlo mientras no haya salido.
- **Reservas** de lo que está agotado pero viene de camino. Cuando llega el envío, las reservas se cubren por orden de llegada y esas unidades quedan apartadas.
- **Boletín** con doble confirmación y baja con un clic.
- **Cuentas opcionales**: historial, lista de deseos y direcciones. Al confirmar el correo se te vinculan los pedidos que hiciste como invitado.
- **Panel** (`/admin`): pedidos, reservas, stock por tienda y almacén, precios, suscriptores, correos enviados y conversaciones del asistente.
- **Asistente** en la esquina de cada página. Con una clave de Gemini o Groq contesta con IA; sin clave, en un modo guiado más sencillo.

## Stack

- Next.js 16 (App Router, Cache Components) y TypeScript estricto
- PostgreSQL en Neon con Drizzle ORM y migraciones versionadas
- Zod para validar todo lo que entra
- CSS Modules con tokens propios, sin librerías de componentes
- Vitest (unitarios e integración contra un Postgres de verdad en memoria)

## Decisiones que me parecen interesantes

**Stock sin carreras.** El pedido descuenta stock con un `UPDATE … WHERE quantity >= n` dentro de una transacción, repartiendo entre tienda y almacén. Si no hay, falla limpio y no queda nada a medias. La disponibilidad que ve el cliente sale de una vista (`variant_availability`) que junta stock, envíos en camino y reservas.

**Enlaces en vez de contraseñas.** Pedidos, reservas, confirmaciones y cambios de contraseña van con tokens aleatorios de 32 bytes. En la base de datos solo se guarda su hash, así que una copia de la base no sirve para entrar en ningún pedido. Las páginas que consumen un enlace piden un clic, porque los filtros de correo abren los enlaces solos.

**El asistente no puede hacer daño aunque quiera.** Sus consultas van en una transacción de solo lectura con un rol de Postgres (`assistant_ro`) que solo puede leer cinco vistas sin nombres, direcciones ni correos. Al proveedor de IA nunca le llega un correo: se cambia por `[correo-1]` y el servidor lo traduce al buscar el pedido. Lo que escribe la persona no entra en las instrucciones del sistema, el modelo solo puede usar seis herramientas declaradas y validadas con Zod, y hay un tope de vueltas y de mensajes. Si el proveedor falla, contesta el modo guiado.

**Contraseñas y abuso.** Argon2id con los parámetros de OWASP, misma respuesta y mismo tiempo exista o no la cuenta, límites de intentos por IP (guardada como hash con sal) y por correo, y nada que diga si un correo está registrado.

**Cabeceras.** CSP sin orígenes externos (las fuentes van empaquetadas y la IA se llama desde el servidor), `frame-ancestors 'none'`, HSTS y compañía. La CSP lleva `'unsafe-inline'` en scripts: con Cache Components un nonce obligaría a renderizar cada página en cada visita, y lo he preferido así.

**Accesibilidad y rendimiento.** Navegable con teclado, foco visible, regiones `aria-live` donde cambia algo, respeto a `prefers-reduced-motion` y tema claro u oscuro según el sistema. En Lighthouse (móvil, build de producción) la portada, el catálogo y la ficha sacan 93 o más en rendimiento y 100 en accesibilidad, buenas prácticas y SEO. Las fichas llevan datos estructurados de producto (JSON-LD), hay `sitemap.xml` y `robots.txt` deja fuera lo privado.

## Ejecutarlo en local

No hace falta instalar Postgres: si no hay `DATABASE_URL`, el proyecto usa [PGlite](https://pglite.dev), un Postgres embebido que guarda los datos en `./.data`.

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Y abre http://localhost:3000. Los correos no salen: se escriben en la consola del servidor (con sus enlaces) y quedan apuntados en el panel.

Para el panel, genera el hash de tu contraseña y ponlo en `.env.local` junto a tu correo:

```bash
npm run admin:hash
```

Para el asistente con IA, pon una clave de Gemini (o Groq) en `.env.local`. Sin clave funciona igual, en modo guiado. Todas las variables están explicadas en [`.env.example`](.env.example).

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | servidor de desarrollo |
| `npm run build` / `npm start` | build de producción y servirlo |
| `npm run db:generate` | genera una migración a partir de los cambios en el esquema |
| `npm run db:migrate` | aplica las migraciones pendientes |
| `npm run db:seed` | vacía la base de datos y carga el catálogo de ejemplo (en una base remota pide `-- --remoto`) |
| `npm run db:assistant-role` | crea en Neon el usuario de solo lectura del asistente |
| `npm run admin:hash` | hash Argon2id de la contraseña del panel |
| `npm test` | tests |
| `npm run typecheck` / `npm run lint` | tipos y lint |

## Secretos

Ninguna clave va en el repositorio. Antes de cada commit se ejecuta `scripts/check-secrets.mjs`, que bloquea el commit si encuentra archivos `.env`, URLs de Postgres con contraseña, claves de API o hashes de contraseña.

## Documentación

- [Modelo de datos y diagrama ER](docs/er.md)
- [Cómo lo despliego en Neon y Vercel](docs/despliegue.md)
