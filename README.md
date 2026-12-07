# El Botín del Arconte

Tienda online de cultura friki que no vende nada: es un proyecto de portafolio. Cartas coleccionables, figuras, merchandising, videojuegos y juegos de mesa de universos inventados, con su catálogo, carrito, pedidos, reservas, cuentas opcionales y panel de administración.

> **Proyecto de demostración.** No se realizan ventas ni cobros reales. Todos los productos, personajes y universos son ficticios.

Está en construcción. Este README crece con cada fase.

## Stack

- Next.js 16 (App Router) y TypeScript estricto
- PostgreSQL en Neon con Drizzle ORM y migraciones versionadas
- Zod para validar todo lo que entra
- CSS Modules con tokens propios, sin librerías de componentes
- Vitest

## Ejecutarlo en local

No hace falta instalar Postgres: si no hay `DATABASE_URL`, el proyecto usa [PGlite](https://pglite.dev), un Postgres embebido que guarda los datos en `./.data`.

```bash
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

Y abre http://localhost:3000.

Para usar una base de datos de verdad, copia `.env.example` a `.env.local` y pon tu `DATABASE_URL`.

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | servidor de desarrollo |
| `npm run db:generate` | genera una migración a partir de los cambios en el esquema |
| `npm run db:migrate` | aplica las migraciones pendientes |
| `npm run db:seed` | vacía la base de datos y carga el catálogo de ejemplo (en una base remota pide `-- --remoto`) |
| `npm test` | tests |
| `npm run typecheck` | comprobación de tipos |

## Secretos

Ninguna clave va en el repositorio. Antes de cada commit se ejecuta `scripts/check-secrets.mjs`, que bloquea el commit si encuentra archivos `.env`, URLs de Postgres con contraseña o claves de API.

## Documentación

- [Modelo de datos y diagrama ER](docs/er.md)
