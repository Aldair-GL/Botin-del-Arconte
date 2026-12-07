import { ImageResponse } from "next/og";

export const alt = "El Botín del Arconte, tienda de demostración de cartas, figuras y juegos de mesa";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// La tarjeta que sale al compartir un enlace: papel, sello rojo y el nombre.
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#efe6d2",
          color: "#1e1c18",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: 48,
              background: "#a8322a",
              color: "#efe6d2",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 56,
            }}
          >
            A
          </div>
          <div style={{ fontSize: 34, color: "#4a443a" }}>Tienda de demostración</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 92, lineHeight: 1.05 }}>El Botín del Arconte</div>
          <div style={{ fontSize: 38, marginTop: 20, color: "#4a443a" }}>Cartas, figuras y juegos de mesa de universos inventados</div>
        </div>
        <div style={{ display: "flex", height: 14, background: "#b8915f" }} />
      </div>
    ),
    size,
  );
}
