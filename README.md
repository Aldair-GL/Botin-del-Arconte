<div align="center">

# El Botín del Arconte

**Una tienda friki de cartas, figuras, anime, videojuegos y juegos de mesa. Abierta de noche y sin cobrar nada a nadie.**

[**Ver la demo →**](https://botin-del-arconte.vercel.app)

![Next.js 16](https://img.shields.io/badge/Next.js-16-000?logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-estricto-3178c6?logo=typescript&logoColor=fff)
![PostgreSQL](https://img.shields.io/badge/Postgres-Neon-00e599?logo=postgresql&logoColor=fff)
![Drizzle](https://img.shields.io/badge/Drizzle-ORM-c5f74f?logo=drizzle&logoColor=000)
![Tests](https://img.shields.io/badge/tests-107%20pasando-4dff9e)
![Lighthouse](https://img.shields.io/badge/accesibilidad-100-b57bff)

![Recorrido por la tienda: la carta de la semana inclinándose con el ratón, la búsqueda que entiende «polila» y la ficha de una carta épica](docs/capturas/demo.gif)

</div>

> **Proyecto de portafolio.** No se vende nada ni se cobra nada. Los productos, personajes y universos son inventados; la caja es una simulación y no pide tarjeta.

## Qué es

Una tienda online completa, de las que se pueden usar de verdad: catálogo con buscador y filtros, carrito, pedidos sin cuenta, reservas de lo que está agotado, cuentas opcionales, boletín, panel de administración y un asistente que contesta con los datos de la tienda.

La quise hacer como me gustaría que fuera la tienda de mi barrio si abriera de madrugada: oscura, con luces de neón, cada sección con su color y las cartas raras brillando cuando pasas el ratón por encima.

| La portada | Las secciones |
| --- | --- |
| ![Portada](docs/capturas/portada.webp) | ![Secciones](docs/capturas/secciones.webp) |

| Catálogo con filtros | Ficha de producto |
| --- | --- |
| ![Catálogo](docs/capturas/catalogo.webp) | ![Ficha](docs/capturas/ficha.webp) |

<p align="center"><img src="docs/capturas/movil.jpg" alt="La tienda en el móvil" width="260"></p>

## Qué puedes hacer en ella

- **Buscar con erratas.** «polila» encuentra «Polilla Bibliotecaria»: texto completo en español (`tsvector`) más trigramas (`pg_trgm`).
- **Filtrar** por sección, tipo, universo, rareza, precio, disponibilidad y etiquetas. Los filtros viven en la URL, así que se pueden compartir.
- **Comprar sin cuenta.** Cada pedido tiene un código y un enlace privado para seguirlo o cancelarlo mientras no haya salido.
- **Reservar** lo que está agotado pero viene de camino. Cuando llega el envío, las reservas se cubren por orden de llegada.
- **Apuntarte al boletín**, con doble confirmación y baja en un clic.
- **Tener cuenta si quieres**: historial, lista de deseos y direcciones. Al confirmar el correo se te vinculan los pedidos que hiciste como invitado.
- **Preguntar al asistente** de la esquina: «¿tenéis figuras por menos de 40 €?» o «¿cómo va mi pedido?».
- **Leer lo que una tienda de verdad tiene que contar**: envíos y devoluciones, preguntas frecuentes, las tiendas físicas con sus horarios y partidas, y el aviso legal con privacidad y la lista real de cookies (solo técnicas, por eso no hay banner).
- **Gestionarlo todo desde el panel** (`/admin`): pedidos, reservas, stock por tienda y almacén, precios, suscriptores, correos enviados y conversaciones del asistente.

## El diseño

- **Neón por sección.** Cada categoría tiene su color (cartas violeta, figuras naranja, anime rosa, videojuegos verde, mesa amarillo, accesorios azul) y todo lo que pertenece a ella lo hereda con una sola variable CSS: `data-seccion="figuras"` y listo.
- **Cartas holográficas.** Las fichas se inclinan hacia el ratón y las raras y épicas llevan un brillo que sigue al puntero. Es CSS con cuatro variables que actualiza un componente de 40 líneas; sin librerías.
- **Arte propio en SVG.** Las imágenes de producto no son fotos: se dibujan en el servidor según lo que es cada cosa (un sobre, una caja de juego, una carta con su marco por rareza, una figura en su peana, un vinilo, unos dados…) y llevan impreso el arte de su universo inventado. Misma entrada, mismo dibujo, y ni una imagen de nadie.
- **Fotos con licencia libre** para el ambiente, elegidas sin marcas ni personajes reconocibles. [Créditos](docs/creditos-fotos.md).
- **Accesible.** Navegable con teclado, foco visible, regiones `aria-live` donde cambia algo y todas las animaciones se paran con `prefers-reduced-motion`.

## Stack

| | |
| --- | --- |
| Framework | Next.js 16 (App Router, Cache Components) y React 19 |
| Lenguaje | TypeScript estricto |
| Base de datos | PostgreSQL en Neon, Drizzle ORM y migraciones versionadas |
| Validación | Zod en todo lo que entra |
| Estilos | CSS Modules con tokens propios, sin librerías de componentes |
| Tests | Vitest, con integración contra un Postgres real en memoria (PGlite) |
| Despliegue | Vercel + Neon, ambos en Frankfurt |

## Decisiones que me parecen interesantes

**Stock sin carreras.** El pedido descuenta stock con un `UPDATE … WHERE quantity >= n` dentro de una transacción, repartiendo entre tienda y almacén. Si no hay, falla limpio y no queda nada a medias. La disponibilidad que ve el cliente sale de una vista (`variant_availability`) que junta stock, envíos en camino y reservas.

**Enlaces en vez de contraseñas.** Pedidos, reservas, confirmaciones y cambios de contraseña van con tokens aleatorios de 32 bytes. En la base de datos solo se guarda su hash, así que una copia de la base no sirve para entrar en ningún pedido. Las páginas que consumen un enlace piden un clic, porque los filtros de correo abren los enlaces solos.

**El asistente no puede hacer daño aunque quiera.** Sus consultas van en una transacción de solo lectura con un rol de Postgres (`assistant_ro`) que solo puede leer cinco vistas sin nombres, direcciones ni correos. Al proveedor de IA nunca le llega un correo: se cambia por `[correo-1]` y el servidor lo traduce al buscar el pedido. El modelo solo puede usar seis herramientas declaradas y validadas con Zod, con tope de vueltas y de mensajes. Sin clave de IA, o si el proveedor falla, contesta un modo guiado.

**Contraseñas y abuso.** Argon2id con los parámetros de OWASP, misma respuesta y mismo tiempo exista o no la cuenta, límites de intentos por IP (guardada como hash con sal) y por correo, y nada que diga si un correo está registrado.

**Cabeceras.** CSP sin orígenes externos (las fuentes van empaquetadas y la IA se llama desde el servidor), `frame-ancestors 'none'`, HSTS y compañía. La CSP lleva `'unsafe-inline'` en scripts: con Cache Components un nonce obligaría a renderizar cada página en cada visita, y lo he preferido así.

**Rendimiento.** Las páginas se sirven con una parte estática prerenderizada y lo dinámico (carrito, cuenta) llega después por streaming. En Lighthouse (móvil, build de producción) la portada, el catálogo y la ficha sacan 87-90 en rendimiento y 100 en accesibilidad, buenas prácticas y SEO. Las fichas llevan datos estructurados de producto (JSON-LD), hay `sitemap.xml` y `robots.txt` deja fuera lo privado.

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

## Cómo está organizado

```
src/
  app/            rutas (tienda, producto, carrito, caja, pedido, cuenta, admin, api)
  components/     componentes por zona, cada uno con su CSS Module
  server/
    db/           esquema de Drizzle y conexión (Neon o PGlite)
    repositories/ consultas SQL
    services/     reglas de negocio (pedidos, reservas, cuentas, boletín…)
    assistant/    el asistente: herramientas, proveedores de IA y modo guiado
    art/          las ilustraciones SVG de los productos
  styles/tokens.css   colores, tipografía y espaciado
drizzle/          migraciones
tests/            unitarios e integración
```

## Secretos

Ninguna clave va en el repositorio. Antes de cada commit se ejecuta `scripts/check-secrets.mjs`, que bloquea el commit si encuentra archivos `.env`, URLs de Postgres con contraseña, claves de API o hashes de contraseña.

## Más documentación

- [Modelo de datos y diagrama ER](docs/er.md)
- [Cómo lo despliego en Neon y Vercel](docs/despliegue.md)
- [Créditos de las fotos](docs/creditos-fotos.md)
