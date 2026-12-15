import type { NewsletterBlock, NewsletterDocument } from "@/content/types";
import {
  EMAIL_COLORS,
  emailButtonRow,
  emailEyebrow,
  emailFallbackLink,
  emailFooterRow,
  emailHeaderRow,
  emailParagraph,
  emailSectionRow,
  emailShell,
  escapeHtml,
  footerLinks,
  normalizeOrigin,
} from "@/lib/email/layout";

function esc(value: string): string {
  return escapeHtml(value);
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

function renderBlock(block: NewsletterBlock): string {
  switch (block.kind) {
    case "paragraph":
      return `<p style="margin:0 0 18px;font-family:inherit;font-size:16px;line-height:1.75;color:${EMAIL_COLORS.muted};">${esc(block.text)}</p>`;
    case "heading":
      return `<h2 style="margin:28px 0 12px;font-family:inherit;font-size:22px;line-height:1.1;font-weight:700;letter-spacing:-.01em;text-transform:uppercase;color:${EMAIL_COLORS.starlight};">${esc(block.text)}</h2>`;
    case "quote":
      return `<blockquote style="margin:22px 0;padding:4px 0 4px 18px;border-left:3px solid ${EMAIL_COLORS.ember};font-size:19px;line-height:1.5;font-style:italic;color:${EMAIL_COLORS.starlight};">${esc(block.text)}</blockquote>`;
    case "list":
      return `<ul style="margin:0 0 18px;padding-left:22px;font-size:16px;line-height:1.8;color:${EMAIL_COLORS.muted};">${block.items.map((item) => `<li style="margin-bottom:4px;">${esc(item)}</li>`).join("")}</ul>`;
    case "image": {
      const lines = [block.caption, block.credit].filter((value): value is string => Boolean(value));
      const figcaption = lines.length > 0
        ? `<figcaption style="margin-top:8px;font-size:12px;line-height:1.6;color:${EMAIL_COLORS.muted};">${lines.map((line) => esc(line)).join("<br>")}</figcaption>`
        : "";
      return `<figure style="margin:20px 0;"><img src="${esc(block.src)}" alt="${esc(block.alt)}" width="${esc(String(block.width))}" height="${esc(String(block.height))}" style="width:100%;height:auto;display:block">${figcaption}</figure>`;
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
        ? `<figcaption style="margin-top:8px;font-size:12px;line-height:1.6;color:${EMAIL_COLORS.muted};">${esc(captionLine)}</figcaption>`
        : "";
      return `<figure style="margin:20px 0;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;table-layout:fixed">${rows.join("")}</table>${figcaption}</figure>`;
    }
  }
}

export function renderNewsletterHtml(input: { edition: NewsletterDocument; origin: string; unsubscribeUrl: string }): string {
  const { edition, unsubscribeUrl } = input;
  const origin = normalizeOrigin(input.origin);
  const url = `${origin}/newsletter/${edition.slug ?? edition.id}`;
  const coverUrl = edition.content.coverUrl?.trim();
  const title = edition.content.title;

  const rows: string[] = [
    emailHeaderRow({ origin, rightLabel: "Cartas desde 2060" }),
  ];

  if (coverUrl) {
    const coverAlt = edition.content.coverAlt?.trim() || title;
    rows.push(
      emailSectionRow({
        padding: "32px 32px 0",
        content: `<img src="${esc(coverUrl)}" alt="${esc(coverAlt)}" style="display:block;width:100%;height:auto;border:0;">`,
      }),
    );
  }

  rows.push(
    emailSectionRow({
      padding: coverUrl ? "30px 32px 0" : "38px 32px 0",
      content: [
        emailEyebrow("Edición · Newsletter"),
        `<h1 style="margin:0 0 18px;font-family:inherit;font-size:36px;line-height:1.02;font-weight:700;letter-spacing:-.01em;text-transform:uppercase;color:${EMAIL_COLORS.starlight};">${esc(title)}</h1>`,
        emailParagraph(`<span style="font-size:17px;line-height:1.7;">${esc(edition.content.excerpt)}</span>`),
      ].join(""),
    }),
    emailSectionRow({
      padding: "0 32px 26px",
      content: edition.content.body.map(renderBlock).join("\n"),
    }),
    emailButtonRow({
      label: "Leer en línea",
      href: url,
      fallback: `Leela en el navegador: ${emailFallbackLink(url)}`,
    }),
    emailFooterRow({ origin, linksHtml: footerLinks({ origin, unsubscribeUrl }) }),
  );

  return emailShell({
    title,
    preheader: edition.content.excerpt,
    rows: rows.join("\n"),
  });
}
