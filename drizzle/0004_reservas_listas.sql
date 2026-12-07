DROP VIEW "public"."variant_availability";--> statement-breakpoint
CREATE VIEW "public"."variant_availability" AS (
  select
    v.id as variant_id,
    v.product_id,
    coalesce((
      select sum(sl.quantity) from stock_levels sl
      join locations l on l.id = sl.location_id
      where sl.variant_id = v.id and l.kind in ('store', 'warehouse')
    ), 0)::int as on_hand,
    coalesce((
      select sum(s.quantity) from incoming_shipments s
      where s.variant_id = v.id and s.status = 'in_transit'
    ), 0)::int as incoming,
    coalesce((
      select sum(r.quantity) from reservations r
      where r.variant_id = v.id and r.status = 'active'
    ), 0)::int as reserved,
    (
      select min(s.expected_on) from incoming_shipments s
      where s.variant_id = v.id and s.status = 'in_transit'
    ) as next_arrival
  from product_variants v
  where v.active
);