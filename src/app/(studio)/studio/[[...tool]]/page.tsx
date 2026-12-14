import type { Metadata } from "next";
import { metadata as studioMetadata } from "next-sanity/studio";
import { isSanityConfigured, missingSanityEnv } from "@/sanity/env";
import StudioClient from "./studio-client";

export const dynamic = "force-static";

export const metadata: Metadata = {
  ...studioMetadata,
  title: "Post-Cronos · Estudio",
};

export { viewport } from "next-sanity/studio";

export default function StudioPage() {
  if (!isSanityConfigured) {
    const missing = missingSanityEnv().join(", ");
    return (
      <main
        style={{
          minHeight: "100svh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          margin: 0,
          padding: "2rem",
          background: "#04050a",
          color: "#f3f5fa",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          lineHeight: 1.5,
        }}
      >
        <section style={{ maxWidth: "36rem" }}>
          <p
            style={{
              margin: 0,
              fontSize: "0.75rem",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#f0dcb2",
            }}
          >
            Post-Cronos · Estudio
          </p>
          <h1 style={{ margin: "1rem 0 0", fontSize: "1.75rem", fontWeight: 600 }}>
            El Estudio de Sanity no está configurado
          </h1>
          <p style={{ margin: "1rem 0 0", color: "#98a1b1" }}>
            Faltan las variables de entorno{" "}
            <code style={{ color: "#f3f5fa" }}>{missing}</code>. Definilas con el ID del
            proyecto y el dataset de Sanity y volvé a compilar la aplicación para habilitar el
            Estudio en <code style={{ color: "#f3f5fa" }}>/studio</code>.
          </p>
        </section>
      </main>
    );
  }

  return <StudioClient />;
}
