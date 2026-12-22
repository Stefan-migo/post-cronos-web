import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PostCronosLogotype } from "@/components/brand/post-cronos-logotype";

const SVG_MASTER = path.join(process.cwd(), "public/brand/logotipo-oficial-blanco.svg");

type Shape = { tag: string; geometry: string };

function geometryOf(tag: string, attrs: string): string {
  if (tag === "path") {
    const d = /d="([^"]*)"/.exec(attrs)?.[1] ?? "";
    return d;
  }
  if (tag === "polygon" || tag === "polyline") {
    return /points="([^"]*)"/.exec(attrs)?.[1] ?? "";
  }
  if (tag === "rect") {
    const pick = (name: string) => new RegExp(`${name}="([^"]*)"`).exec(attrs)?.[1] ?? "";
    return [pick("x"), pick("y"), pick("width"), pick("height")].join(" ");
  }
  return "";
}

function shapesOf(source: string): Shape[] {
  const shapes: Shape[] = [];
  const pattern = /<(path|polygon|polyline|rect)\b([^>]*)>/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source))) {
    const tag = match[1] ?? "";
    const attrs = match[2] ?? "";
    shapes.push({ tag, geometry: geometryOf(tag, attrs) });
  }
  return shapes;
}

function masterShapes(): Shape[] {
  const source = readFileSync(SVG_MASTER, "utf8");
  // Drop the first <path> that shares line 1 with <svg>/<g>: keep every element.
  return shapesOf(source);
}

function renderedShapes(): Shape[] {
  const markup = renderToStaticMarkup(createElement(PostCronosLogotype, {}));
  return shapesOf(markup);
}

describe("PostCronosLogotype fidelity against the official SVG master", () => {
  it("reproduces every shape of the master, in the same order and geometry", () => {
    expect(renderedShapes()).toEqual(masterShapes());
  });

  it("keeps the lower triangle (polyline) between its polygon and the last O rects", () => {
    const shapes = renderedShapes();
    const polylineIndex = shapes.findIndex((shape) => shape.tag === "polyline");
    expect(polylineIndex).toBeGreaterThan(-1);
    expect(shapes[polylineIndex]?.geometry).toBe("304.38 30.01 307.21 37.71 310.12 30.01");
    expect(shapes[polylineIndex - 1]).toEqual({
      tag: "polygon",
      geometry: "307.25 21.62 304.34 29.32 310.08 29.32 307.25 21.62",
    });
    expect(shapes.slice(polylineIndex + 1, polylineIndex + 3)).toEqual([
      { tag: "rect", geometry: "393.15 23.89 4.31 5.8" },
      { tag: "rect", geometry: "393.19 30.46 4.31 5.67" },
    ]);
  });

  it("staggers every shape as its own glyph with a sequential index", () => {
    const markup = renderToStaticMarkup(createElement(PostCronosLogotype, {}));
    const glyphs = [...markup.matchAll(/<(?:path|polygon|polyline|rect)\b[^>]*class="pc-glyph"[^>]*>/g)];
    expect(glyphs.length).toBe(masterShapes().length);
    glyphs.forEach((glyph, index) => {
      expect(glyph[0]).toContain(`--i:${index}`);
    });
  });

  it("keeps the accessible title on the svg", () => {
    const markup = renderToStaticMarkup(createElement(PostCronosLogotype, {}));
    expect(markup).toContain('role="img"');
    expect(markup).toContain('aria-label="Post-Cronos"');
    expect(markup).toContain("<title>Post-Cronos</title>");
  });
});
