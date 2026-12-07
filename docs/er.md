# Modelo de datos

El esquema vive en `src/server/db/schema/` y las migraciones en `drizzle/`. Los importes van siempre en céntimos (`integer`).

```mermaid
erDiagram
  categories ||--o{ categories : "subcategorías"
  categories ||--o{ products : "clasifica"
  universes |o--o{ products : "ambienta"
  products ||--|{ product_variants : "se vende como"
  products ||--o{ product_images : "se ilustra con"
  product_variants |o--o{ product_images : "imagen específica"
  products ||--o{ product_tags : ""
  tags ||--o{ product_tags : ""

  suppliers |o--o{ locations : "es una ubicación"
  product_variants ||--o{ stock_levels : "tiene stock en"
  locations ||--o{ stock_levels : "guarda"
  product_variants ||--o{ incoming_shipments : "viene de camino"
  locations ||--o{ incoming_shipments : "origen / destino"

  customers ||--o{ sessions : "inicia"
  customers ||--o{ account_tokens : "recibe"
  customers ||--o{ addresses : "guarda"
  customers ||--o| wishlists : "tiene"
  wishlists ||--o{ wishlist_items : ""
  products ||--o{ wishlist_items : ""
  products ||--o{ reviews : "recibe"
  customers |o--o{ reviews : "escribe"

  customers |o--o{ carts : "es dueño de"
  carts ||--o{ cart_items : "contiene"
  product_variants ||--o{ cart_items : ""
  customers |o--o{ orders : "hace"
  orders ||--|{ order_items : "incluye"
  product_variants ||--o{ order_items : "se vendió como"
  orders ||--o{ order_events : "historial"

  product_variants ||--o{ reservations : "se reserva"
  locations ||--o{ reservations : "llega desde"
  customers |o--o{ reservations : "hace"
  reservations ||--o{ reservation_events : "historial"

  customers |o--o| newsletter_subscribers : "se suscribe"
  assistant_conversations ||--o{ assistant_messages : "contiene"
```

Tablas sueltas, sin relaciones: `outbound_emails` (registro de correos enviados o simulados) y `rate_limits` (contadores por ventana de tiempo).

## Las relaciones, una por línea

- **categories → categories**: una categoría puede tener una madre; así salen «Cartas › Sobres».
- **categories → products**: cada producto está en exactamente una categoría (la hoja, no la madre).
- **universes → products**: un producto puede pertenecer a un universo ficticio o a ninguno (fundas, dados…).
- **products → product_variants**: todo producto tiene al menos una variante; precio, SKU y stock van en la variante, no en el producto.
- **products → product_images**: galería ordenada por `position`; una imagen puede ir ligada a una variante concreta.
- **products ↔ tags**: muchos a muchos mediante `product_tags`.
- **suppliers → locations**: un proveedor aparece también como ubicación de tipo `supplier`, para poder ser origen de envíos y reservas (lo garantiza un `CHECK`).
- **product_variants ↔ locations (stock_levels)**: cuántas unidades hay de cada variante en cada sitio; nunca negativo.
- **product_variants → incoming_shipments**: mercancía que viene de la tienda hermana, del almacén o de un proveedor, con fecha estimada; es lo que se puede reservar.
- **customers → sessions**: sesiones con el hash del token; el admin tiene sesiones sin cliente (`is_admin`).
- **customers → account_tokens**: enlaces de un solo uso que van por correo (verificar el correo, cambiar la contraseña); solo el hash, con caducidad.
- **customers → addresses**: direcciones guardadas, como mucho una por defecto (índice único parcial).
- **customers → wishlists → wishlist_items ← products**: una lista de deseos por cliente.
- **products → reviews ← customers**: una reseña por cliente y producto; las de invitado no tienen cliente.
- **carts → cart_items ← product_variants**: carrito de invitado (cookie) o de cliente, de 1 a 20 unidades por línea.
- **customers → orders**: opcional; un invitado compra solo con su correo.
- **orders → order_items**: líneas con nombre, SKU y precio copiados en el momento de comprar (precio histórico).
- **product_variants → order_items**: `restrict`, una variante vendida no se puede borrar, solo desactivar.
- **orders → order_events** y **reservations → reservation_events**: cada cambio de estado, quién lo hizo y cuándo.
- **product_variants / locations / customers → reservations**: qué se reserva, de dónde viene y, si hay cuenta, de quién es.
- **customers → newsletter_subscribers**: opcional; se puede estar suscrito sin cuenta.
- **assistant_conversations → assistant_messages**: conversaciones del chat, sin datos personales (se limpian antes de guardar).

## Vistas

- **variant_availability**: por variante, unidades en tienda y almacén, lo que viene de camino, lo apartado en reservas activas y la próxima llegada. La usan el catálogo, la ficha y el panel.
- **v_catalogo, v_stock, v_estado_pedido, v_pedido_lineas, v_estado_reserva**: lo único que puede leer el asistente (rol `assistant_ro`). Sin nombres, direcciones ni correos; el correo de pedidos y reservas va como sha256 para comprobar «código + correo» sin exponerlo.
