import { ImageResponse } from "next/og";

export const alt = "El Botín del Arconte, tienda de demostración de cartas, figuras y juegos de mesa";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NEONES = ["#b57bff", "#ff8a3d", "#ff4fa3", "#4dff9e", "#ffd23d", "#3dd8ff"];

// La tarjeta que sale al compartir un enlace: la noche, el nombre y una tira con los seis neones.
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
          background: "radial-gradient(circle at 85% 10%, #3a1f66 0%, #0d0b14 60%)",
          color: "#f4f0fb",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: 11,
              background: "#4dff9e",
              boxShadow: "0 0 24px #4dff9e",
            }}
          />
          <div style={{ fontSize: 30, letterSpacing: 6, color: "#4dff9e" }}>TIENDA FRIKI · ABIERTA DE NOCHE</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 104, fontWeight: 800, lineHeight: 1, letterSpacing: -3 }}>El Botín del Arconte</div>
          <div style={{ fontSize: 38, marginTop: 24, color: "#c9c1dc" }}>
            Cartas, figuras, anime, videojuegos y juegos de mesa
          </div>
        </div>
        <div style={{ display: "flex", gap: 12 }}>
          {NEONES.map((c) => (
            <div key={c} style={{ display: "flex", flex: 1, height: 14, borderRadius: 7, background: c }} />
          ))}
        </div>
      </div>
    ),
    size,
  );
}
