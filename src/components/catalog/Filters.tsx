import Form from "next/form";
import Link from "next/link";
import type { CategoryNode } from "@/server/services/catalog";
import type { CatalogQuery } from "@/server/validation/catalog";
import { AutoSubmit } from "./AutoSubmit";
import styles from "./Filters.module.css";

type Props = {
  action: string;
  query: CatalogQuery;
  category: CategoryNode | null;
  categories: CategoryNode[];
  universes: { slug: string; name: string }[];
  tags: { slug: string; name: string }[];
};

const RAREZAS = [
  ["comun", "Común"],
  ["rara", "Rara"],
  ["epica", "Épica"],
] as const;

const ORDENES = [
  ["destacados", "Destacados"],
  ["relevancia", "Lo que más se parece a tu búsqueda"],
  ["novedades", "Lo último que ha llegado"],
  ["precio-asc", "Precio: de menos a más"],
  ["precio-desc", "Precio: de más a menos"],
  ["nombre", "Nombre (A-Z)"],
] as const;

export function Filters({ action, query, category, categories, universes, tags }: Props) {
  const subs = category ? category.children : categories.flatMap((c) => c.children);
  const active =
    query.sub.length +
    query.universo.length +
    query.rareza.length +
    query.etiqueta.length +
    (query.disp ? 1 : 0) +
    (query.min !== undefined ? 1 : 0) +
    (query.max !== undefined ? 1 : 0);

  return (
    <details className={styles.panel}>
      <summary className={styles.resumen}>
        Filtros{active > 0 && <span className={styles.cuenta}> · {active} activos</span>}
      </summary>

      <Form action={action} className={styles.form} id="filtros">
        <AutoSubmit formId="filtros" />

        <div className={styles.grupo}>
          <label htmlFor="f-q" className={styles.titulo}>
            Buscar dentro
          </label>
          <input id="f-q" name="q" type="search" defaultValue={query.q ?? ""} maxLength={80} />
        </div>

        <div className={styles.grupo}>
          <label htmlFor="f-orden" className={styles.titulo}>
            Ordenar por
          </label>
          <select id="f-orden" name="orden" defaultValue={query.orden ?? (query.q ? "relevancia" : "destacados")}>
            {ORDENES.filter(([value]) => value !== "relevancia" || query.q).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <fieldset className={styles.grupo}>
          <legend className={styles.titulo}>Disponibilidad</legend>
          {[
            ["", "Todo"],
            ["stock", "En stock"],
            ["reserva", "Para reservar"],
          ].map(([value, label]) => (
            <label key={value} className={styles.opcion}>
              <input type="radio" name="disp" value={value} defaultChecked={(query.disp ?? "") === value} />
              {label}
            </label>
          ))}
        </fieldset>

        <fieldset className={styles.grupo}>
          <legend className={styles.titulo}>Rareza</legend>
          {RAREZAS.map(([value, label]) => (
            <label key={value} className={styles.opcion}>
              <input type="checkbox" name="rareza" value={value} defaultChecked={query.rareza.includes(value)} />
              <span data-rareza={value}>{label}</span>
            </label>
          ))}
        </fieldset>

        <fieldset className={styles.grupo}>
          <legend className={styles.titulo}>Precio (€)</legend>
          <div className={styles.precios}>
            <label>
              <span className="visualmente-oculto">Precio mínimo en euros</span>
              <input name="min" type="number" inputMode="decimal" min={0} step="any" placeholder="desde" defaultValue={query.min ?? ""} />
            </label>
            <span aria-hidden="true">–</span>
            <label>
              <span className="visualmente-oculto">Precio máximo en euros</span>
              <input name="max" type="number" inputMode="decimal" min={0} step="any" placeholder="hasta" defaultValue={query.max ?? ""} />
            </label>
          </div>
        </fieldset>

        <fieldset className={styles.grupo}>
          <legend className={styles.titulo}>{category ? "Tipo" : "Sección"}</legend>
          {subs.map((s) => (
            <label key={s.slug} className={styles.opcion}>
              <input type="checkbox" name="sub" value={s.slug} defaultChecked={query.sub.includes(s.slug)} />
              {s.name}
            </label>
          ))}
        </fieldset>

        <fieldset className={styles.grupo}>
          <legend className={styles.titulo}>Universo</legend>
          {universes.map((u) => (
            <label key={u.slug} className={styles.opcion}>
              <input type="checkbox" name="universo" value={u.slug} defaultChecked={query.universo.includes(u.slug)} />
              {u.name}
            </label>
          ))}
        </fieldset>

        <fieldset className={styles.grupo}>
          <legend className={styles.titulo}>Etiquetas</legend>
          <div className={styles.etiquetas}>
            {tags.map((t) => (
              <label key={t.slug} className={styles.etiqueta}>
                <input type="checkbox" name="etiqueta" value={t.slug} defaultChecked={query.etiqueta.includes(t.slug)} />
                <span>{t.name}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <div className={styles.acciones}>
          <button type="submit">Aplicar</button>
          <Link href={action}>Quitar filtros</Link>
        </div>
      </Form>
    </details>
  );
}
