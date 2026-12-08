import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/product/ProductGrid";
import { seccion } from "@/lib/secciones";
import { getCategoryTree, getFilterOptions, listCatalog } from "@/server/services/catalog";
import {
  catalogQueryToSearchParams,
  parseCatalogQuery,
  type CatalogQuery,
} from "@/server/validation/catalog";
import { Filters } from "./Filters";
import styles from "./CatalogView.module.css";

type Props = {
  categorySlug: Promise<string | null>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const RAREZA_NOMBRE = { comun: "Común", rara: "Rara", epica: "Épica" } as const;

export async function CatalogView(props: Props) {
  const [categorySlug, raw] = await Promise.all([props.categorySlug, props.searchParams]);
  const query = parseCatalogQuery(raw);

  const [page, categories, options] = await Promise.all([
    listCatalog(categorySlug, query),
    getCategoryTree(),
    getFilterOptions(),
  ]);
  if (!page) notFound();

  const basePath = categorySlug ? `/tienda/${categorySlug}` : "/tienda";
  const href = (q: Partial<CatalogQuery>) => {
    const qs = catalogQueryToSearchParams(q).toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
  const without = (patch: Partial<CatalogQuery>) => href({ ...query, pagina: 1, ...patch });

  const subNames = new Map(categories.flatMap((c) => c.children).map((c) => [c.slug, c.name]));
  const universeNames = new Map(options.universes.map((u) => [u.slug, u.name]));
  const tagNames = new Map(options.tags.map((t) => [t.slug, t.name]));

  const chips: { label: string; href: string }[] = [
    ...(query.q ? [{ label: `«${query.q}»`, href: without({ q: undefined }) }] : []),
    ...query.sub.map((s) => ({
      label: subNames.get(s) ?? s,
      href: without({ sub: query.sub.filter((x) => x !== s) }),
    })),
    ...query.universo.map((u) => ({
      label: universeNames.get(u) ?? u,
      href: without({ universo: query.universo.filter((x) => x !== u) }),
    })),
    ...query.rareza.map((r) => ({
      label: RAREZA_NOMBRE[r],
      href: without({ rareza: query.rareza.filter((x) => x !== r) }),
    })),
    ...query.etiqueta.map((t) => ({
      label: tagNames.get(t) ?? t,
      href: without({ etiqueta: query.etiqueta.filter((x) => x !== t) }),
    })),
    ...(query.disp
      ? [{ label: query.disp === "stock" ? "En stock" : "Para reservar", href: without({ disp: undefined }) }]
      : []),
    ...(query.min !== undefined ? [{ label: `desde ${query.min} €`, href: without({ min: undefined }) }] : []),
    ...(query.max !== undefined ? [{ label: `hasta ${query.max} €`, href: without({ max: undefined }) }] : []),
  ];

  const title = page.category?.name ?? (query.q ? "Resultados de búsqueda" : "Todo el desván");
  const intro =
    page.category?.blurb ??
    (query.q
      ? `Lo que hemos encontrado buscando «${query.q}».`
      : "Todo lo que hay en las estanterías y lo que viene de camino.");

  const foto = seccion(page.category?.slug ?? null).foto;

  return (
    <div className={styles.vista} data-seccion={page.category?.slug}>
      <header className={styles.cabecera}>
        <Image src={foto} alt="" fill preload quality={50} sizes="(min-width: 80rem) 80rem, 100vw" className={styles.cabeceraFoto} />
        {page.category && (
          <nav aria-label="Migas de pan" className={styles.migas}>
            <Link href="/tienda">Tienda</Link> <span aria-hidden="true">/</span>{" "}
            <span aria-current="page">{page.category.name}</span>
          </nav>
        )}
        <h1>{title}</h1>
        <p>{intro}</p>
      </header>

      <Filters
        key={catalogQueryToSearchParams(query).toString()}
        action={basePath}
        query={query}
        category={page.category}
        categories={categories}
        universes={options.universes}
        tags={options.tags}
      />

      <section className={styles.resultados} aria-labelledby="recuento">
        <h2 className="visualmente-oculto">Resultados</h2>
        <div className={styles.barra}>
          <p id="recuento" role="status">
            {page.total === 1 ? "1 pieza" : `${page.total} piezas`}
          </p>
          {chips.length > 0 && (
            <ul role="list" className={styles.chips} aria-label="Filtros activos">
              {chips.map((c) => (
                <li key={c.href + c.label}>
                  <Link href={c.href} aria-label={`Quitar filtro: ${c.label}`}>
                    {c.label} <span aria-hidden="true">×</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {page.items.length > 0 ? (
          <ProductGrid products={page.items} priorityCount={4} />
        ) : (
          <div className={styles.vacio}>
            <h2>Aquí no hay nada… todavía</h2>
            <p>
              Ni el Arconte guarda algo así. Prueba a quitar algún filtro o a buscar con otras
              palabras.
            </p>
            <Link href={basePath}>Ver todo sin filtros</Link>
          </div>
        )}

        {page.pages > 1 && (
          <nav aria-label="Páginas" className={styles.paginas}>
            {page.page > 1 && (
              <Link href={href({ ...query, pagina: page.page - 1 })} rel="prev">
                ← Anterior
              </Link>
            )}
            <ol role="list">
              {Array.from({ length: page.pages }, (_, i) => i + 1).map((n) => (
                <li key={n}>
                  {n === page.page ? (
                    <span aria-current="page">{n}</span>
                  ) : (
                    <Link href={href({ ...query, pagina: n })} aria-label={`Página ${n}`}>
                      {n}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
            {page.page < page.pages && (
              <Link href={href({ ...query, pagina: page.page + 1 })} rel="next">
                Siguiente →
              </Link>
            )}
          </nav>
        )}
      </section>
    </div>
  );
}

export function CatalogSkeleton() {
  return (
    <div className={styles.vista} aria-busy="true">
      <header className={styles.cabecera}>
        <h1>Abriendo cajones…</h1>
      </header>
      <div className={styles.esqueleto} />
    </div>
  );
}
