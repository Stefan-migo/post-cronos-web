import type { NewsletterBlock, NewsletterDocument } from "@/content/types";

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}

type GalleryBlock = Extract<NewsletterBlock, { kind: "gallery" }>;

function galleryCaptionLine(block: GalleryBlock): string {
  const captions = block.images
    .map((image) => image.caption?.trim())
    .filter((caption): caption is string => Boolean(caption));
  const credits = Array.from(
    new Set(
      block.images
        .map((image) => image.credit?.trim())
        .filter((credit): credit is string => Boolean(credit)),
    ),
  );
  return [...captions, ...credits].join(" · ");
}

export function renderBlocksToText(blocks: NewsletterBlock[]): string {
  return blocks.map((block) => {
    switch (block.kind) {
      case "paragraph": return block.text;
      case "heading": return `\n${block.text}\n${"─".repeat(Math.min(block.text.length, 40))}`;
      case "quote": return `“${block.text}”`;
      case "list": return block.items.map((item) => `• ${item}`).join("\n");
      case "image": return [`[Imagen: ${block.alt}]`, block.caption, block.credit].filter(Boolean).join("\n");
      case "gallery": return [
        `[Galería: ${block.images.map((image) => image.alt).join(" · ")}]`,
        galleryCaptionLine(block),
      ].filter(Boolean).join("\n");
    }
  }).join("\n\n");
}

export function renderNewsletterText(input: { edition: NewsletterDocument; origin: string; unsubscribeUrl: string }): string {
  const { edition, origin, unsubscribeUrl } = input;
  return `${edition.content.title}\n\n${edition.content.excerpt}\n\n${renderBlocksToText(edition.content.body)}\n\nLeer en navegador: ${origin}/newsletter/${edition.slug ?? edition.id}\n\nPost-Cronos — Córdoba\nPara dejar de recibir estos mensajes: ${unsubscribeUrl}`;
}

export function renderNewsletterHtml(input: { edition: NewsletterDocument; origin: string; unsubscribeUrl: string }): string {
  const { edition, origin, unsubscribeUrl } = input;
  const body = edition.content.body.map((block) => {
    switch (block.kind) {
      case "paragraph": return `<p style="margin:0 0 18px;line-height:1.65">${esc(block.text)}</p>`;
      case "heading": return `<h2 style="font-size:22px;line-height:1.3;margin:28px 0 12px">${esc(block.text)}</h2>`;
      case "quote": return `<blockquote style="margin:20px 0;padding:12px 18px;border-left:3px solid #9b87f5;color:#d8d2ee">${esc(block.text)}</blockquote>`;
      case "list": return `<ul style="padding-left:24px;line-height:1.7">${block.items.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>`;
      case "image": {
        const lines = [block.caption, block.credit].filter((value): value is string => Boolean(value));
        const figcaption = lines.length > 0 ? `<figcaption style="margin-top:8px">${lines.map((line) => esc(line)).join("<br>")}</figcaption>` : "";
        return `<figure style="margin:20px 0"><img src="${esc(block.src)}" alt="${esc(block.alt)}" width="${esc(String(block.width))}" height="${esc(String(block.height))}" style="max-width:100%;height:auto;display:block">${figcaption}</figure>`;
      }
      case "gallery": {
        const rows: string[] = [];
        for (let index = 0; index < block.images.length; index += block.columns) {
          const cells = block.images.slice(index, index + block.columns).map((image) =>
            `<td style="padding:2px;vertical-align:top"><img src="${esc(image.src)}" alt="${esc(image.alt)}" width="${esc(String(image.width))}" height="${esc(String(image.height))}" style="width:100%;height:auto;display:block"></td>`,
          );
          while (cells.length < block.columns) cells.push('<td style="padding:2px"></td>');
          rows.push(`<tr>${cells.join("")}</tr>`);
        }
        const captionLine = galleryCaptionLine(block);
        const figcaption = captionLine
          ? `<figcaption style="margin-top:8px">${esc(captionLine)}</figcaption>`
          : "";
        return `<figure style="margin:20px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;table-layout:fixed">${rows.join("")}</table>${figcaption}</figure>`;
      }
    }
  }).join("\n");
  const url = `${origin}/newsletter/${edition.slug ?? edition.id}`;
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>${esc(edition.content.title)}</title></head><body style="margin:0;background:#111;color:#f5f2ff;font-family:Arial,sans-serif"><main style="max-width:600px;margin:0 auto;padding:32px 24px"><h1 style="font-size:30px;line-height:1.2">${esc(edition.content.title)}</h1><p style="color:#d0cadb;line-height:1.6">${esc(edition.content.excerpt)}</p><div>${body}</div><p><a style="color:#c6b8ff" href="${esc(url)}">Leer en navegador</a></p><hr style="border:0;border-top:1px solid #554e63;margin:30px 0"><p style="font-size:13px;color:#d0cadb">Post-Cronos — Córdoba</p><p style="font-size:13px"><a style="color:#c6b8ff" href="${esc(unsubscribeUrl)}">Darte de baja</a></p></main></body></html>`;
}
