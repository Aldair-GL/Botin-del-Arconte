-- Lo único que puede leer el asistente: vistas sin nombres, direcciones ni correos.
-- Las vistas se ejecutan con los permisos de su dueño, así que el rol del asistente
-- no necesita (ni tiene) acceso a ninguna tabla.

CREATE VIEW "public"."v_catalogo" AS (
  select
    p.slug,
    p.name,
    p.summary,
    c.slug as category_slug,
    c.name as category_name,
    coalesce(parent.slug, c.slug) as section_slug,
    u.name as universe_name,
    p.rarity::text as rarity,
    p.search_vector,
    min(v.price_cents)::int as from_cents,
    coalesce(sum(a.on_hand), 0)::int as on_hand,
    coalesce(sum(greatest(a.incoming - a.reserved, 0)), 0)::int as reservable,
    min(a.next_arrival) as next_arrival
  from products p
  join categories c on c.id = p.category_id
  left join categories parent on parent.id = c.parent_id
  left join universes u on u.id = p.universe_id
  join product_variants v on v.product_id = p.id and v.active
  join variant_availability a on a.variant_id = v.id
  where p.status = 'active'
  group by p.id, c.slug, c.name, parent.slug, u.name
);--> statement-breakpoint

CREATE VIEW "public"."v_stock" AS (
  select
    p.slug,
    v.sku,
    v.label,
    v.position,
    v.price_cents,
    v.compare_at_cents,
    a.on_hand,
    greatest(a.incoming - a.reserved, 0)::int as reservable,
    a.next_arrival
  from product_variants v
  join products p on p.id = v.product_id
  join variant_availability a on a.variant_id = v.id
  where p.status = 'active' and v.active
);--> statement-breakpoint

-- Pedidos y reservas: solo código, estado y líneas. El correo va como hash (sha256 del
-- correo en minúsculas) para poder comprobar "código + correo" sin exponerlo.
CREATE VIEW "public"."v_estado_pedido" AS (
  select
    o.code,
    o.status::text as status,
    o.created_at,
    o.total_cents,
    encode(sha256(convert_to(lower(o.email), 'UTF8')), 'hex') as email_hash
  from orders o
);--> statement-breakpoint

CREATE VIEW "public"."v_pedido_lineas" AS (
  select o.code, i.product_name, i.variant_label, i.quantity
  from order_items i
  join orders o on o.id = i.order_id
);--> statement-breakpoint

CREATE VIEW "public"."v_estado_reserva" AS (
  select
    r.code,
    r.status::text as status,
    r.quantity,
    r.expected_on,
    p.name as product_name,
    v.label as variant_label,
    encode(sha256(convert_to(lower(r.email), 'UTF8')), 'hex') as email_hash
  from reservations r
  join product_variants v on v.id = r.variant_id
  join products p on p.id = v.product_id
);--> statement-breakpoint

-- Rol sin login: el usuario con el que se conecta el asistente en producción es miembro
-- de este (lo crea `npm run db:assistant-role`, que no deja la contraseña en ningún archivo).
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'assistant_ro') THEN
    CREATE ROLE assistant_ro NOLOGIN;
  END IF;
END
$$;--> statement-breakpoint

GRANT USAGE ON SCHEMA public TO assistant_ro;--> statement-breakpoint
GRANT SELECT ON v_catalogo, v_stock, v_estado_pedido, v_pedido_lineas, v_estado_reserva TO assistant_ro;
