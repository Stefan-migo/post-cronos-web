import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { newsletterBlockSchema } from "@/content/schemas";
import { renderBlocksToText, renderNewsletterHtml } from "@/lib/newsletter/render";
import { fixtureNewsletters } from "@/content/seeds/fixtures";
import { EditionBody } from "@/components/newsletter/edition-body";

const image = {
  kind: "image" as const,
  src: "/newsletter/photo.jpg",
  alt: "A photograph",
  width: 1200,
  height: 800,
  caption: "A caption",
  credit: "Photo credit",
};

describe("newsletter image block", () => {
  it("validates an image with or without credit and rejects blank alt and invalid dimensions", () => {
    expect(newsletterBlockSchema.safeParse(image).success).toBe(true);
    const { credit: _credit, ...withoutCredit } = image;
    expect(newsletterBlockSchema.safeParse(withoutCredit).success).toBe(true);
    expect(newsletterBlockSchema.safeParse({ ...image, alt: "   " }).success).toBe(false);
    for (const dimension of [0, -1, 1.5]) {
      expect(newsletterBlockSchema.safeParse({ ...image, width: dimension }).success).toBe(false);
      expect(newsletterBlockSchema.safeParse({ ...image, height: dimension }).success).toBe(false);
    }
  });

  it("omits the caption line when an image has neither caption nor credit", () => {
    const { credit: _credit, caption: _caption, ...bare } = image;
    const edition = {
      ...fixtureNewsletters[0]!,
      content: { ...fixtureNewsletters[0]!.content, body: [bare] },
    };
    const html = renderNewsletterHtml({ edition, origin: "https://site.test", unsubscribeUrl: "https://site.test/out" });
    expect(html).toContain('alt="A photograph"');
    expect(html).not.toContain("<figcaption");
    expect(renderBlocksToText([bare])).toBe("[Imagen: A photograph]");
    const markup = renderToStaticMarkup(createElement(EditionBody, { blocks: [bare] }));
    expect(markup).not.toContain("<figcaption");
  });

  it("escapes every image value in HTML and preserves attribution in text", () => {
    const block = { ...image, alt: '<script>" &', caption: 'Caption <script>" &', credit: 'Credit <script>" &' };
    const edition = {
      ...fixtureNewsletters[0]!,
      content: { ...fixtureNewsletters[0]!.content, body: [block] },
    };
    const html = renderNewsletterHtml({ edition, origin: "https://site.test", unsubscribeUrl: "https://site.test/out" });
    expect(html).toContain('alt="&lt;script&gt;&quot; &amp;"');
    expect(html).toContain("Caption &lt;script&gt;&quot; &amp;");
    expect(html).toContain("Credit &lt;script&gt;&quot; &amp;");
    expect(html).not.toContain("<script>");
    expect(renderBlocksToText([block])).toContain("[Imagen: <script>\" &]");
    expect(renderBlocksToText([block])).toContain("Credit <script>\" &");
  });

  it("renders all five block kinds in both outputs", () => {
    const blocks = [
      { kind: "paragraph" as const, text: "Paragraph" },
      { kind: "heading" as const, text: "Heading" },
      { kind: "quote" as const, text: "Quote" },
      { kind: "list" as const, items: ["List item"] },
      image,
    ];
    const text = renderBlocksToText(blocks);
    expect(text).toContain("Paragraph");
    expect(text).toContain("Heading");
    expect(text).toContain("Quote");
    expect(text).toContain("List item");
    expect(text).toContain("[Imagen: A photograph]");
    const edition = { ...fixtureNewsletters[0]!, content: { ...fixtureNewsletters[0]!.content, body: blocks } };
    const html = renderNewsletterHtml({ edition, origin: "https://site.test", unsubscribeUrl: "https://site.test/out" });
    for (const value of ["Paragraph", "Heading", "Quote", "List item", "A photograph"]) expect(html).toContain(value);
  });
});

function galleryImage(index: number, overrides: Record<string, unknown> = {}) {
  return {
    src: `/newsletter/photo-${index}.jpg`,
    alt: `Photo ${index} alt`,
    width: 1200,
    height: 800,
    caption: `Caption ${index}`,
    credit: "Photo credit",
    ...overrides,
  };
}

function galleryBlock(overrides: Record<string, unknown> = {}) {
  return {
    kind: "gallery" as const,
    columns: 3 as const,
    images: [galleryImage(1), galleryImage(2), galleryImage(3)],
    ...overrides,
  };
}

describe("newsletter gallery block", () => {
  it("validates a gallery with 2 or 3 columns and 2 to 9 images", () => {
    expect(newsletterBlockSchema.safeParse(galleryBlock()).success).toBe(true);
    expect(
      newsletterBlockSchema.safeParse(galleryBlock({ columns: 2, images: [galleryImage(1), galleryImage(2)] }))
        .success,
    ).toBe(true);
    const withoutCaption = { ...galleryImage(1), caption: undefined };
    expect(
      newsletterBlockSchema.safeParse(galleryBlock({ images: [withoutCaption, galleryImage(2)] })).success,
    ).toBe(true);
  });

  it("rejects fewer than 2 or more than 9 images and invalid columns", () => {
    expect(
      newsletterBlockSchema.safeParse(galleryBlock({ images: [galleryImage(1)] })).success,
    ).toBe(false);
    expect(
      newsletterBlockSchema.safeParse({
        ...galleryBlock(),
        images: Array.from({ length: 10 }, (_, index) => galleryImage(index + 1)),
      }).success,
    ).toBe(false);
    expect(newsletterBlockSchema.safeParse(galleryBlock({ columns: 4 })).success).toBe(false);
    expect(newsletterBlockSchema.safeParse(galleryBlock({ columns: 1 })).success).toBe(false);
  });

  it("accepts a gallery image without credit and omits an empty caption line", () => {
    const { credit: _credit, caption: _caption, ...withoutExtras } = galleryImage(2);
    const block = galleryBlock({ images: [galleryImage(1), withoutExtras] });
    expect(newsletterBlockSchema.safeParse(block).success).toBe(true);
    const bare = galleryBlock({
      images: [
        { ...galleryImage(1), caption: undefined, credit: undefined },
        { ...galleryImage(2), caption: undefined, credit: undefined },
      ],
    });
    const markup = renderToStaticMarkup(createElement(EditionBody, { blocks: [bare] }));
    expect(markup).not.toContain("<figcaption");
  });

  it("renders the text line, table grid and one escaped caption/credit line in HTML", () => {
    const block = galleryBlock({
      columns: 2,
      images: [
        galleryImage(1, { alt: 'Alt one <script>" &', caption: 'Cap one <script>" &', credit: 'Credit A <script>" &' }),
        galleryImage(2, { alt: "Alt two", caption: "Cap two", credit: 'Credit A <script>" &' }),
        galleryImage(3, { alt: "Alt three", caption: "", credit: "Credit B" }),
      ],
    });

    const text = renderBlocksToText([block]);
    expect(text).toContain("[Galería: Alt one <script>\" & · Alt two · Alt three]");
    expect(text).toContain('Cap one <script>" & · Cap two · Credit A <script>" & · Credit B');

    const edition = {
      ...fixtureNewsletters[0]!,
      content: { ...fixtureNewsletters[0]!.content, body: [block] },
    };
    const html = renderNewsletterHtml({ edition, origin: "https://site.test", unsubscribeUrl: "https://site.test/out" });
    expect(html).toContain('alt="Alt one &lt;script&gt;&quot; &amp;"');
    expect(html).toContain('alt="Alt two"');
    expect(html).toContain('alt="Alt three"');
    expect(html).toContain('src="/newsletter/photo-1.jpg"');
    expect(html).toContain('width="1200"');
    expect(html).toContain('height="800"');
    expect(html).toContain('style="width:100%;height:auto;display:block"');
    expect(html).toContain('role="presentation"');
    expect(html).toContain('width="100%"');
    expect(html).toContain('cellpadding="0"');
    expect(html).toContain('cellspacing="0"');
    expect(html).toContain("Cap one &lt;script&gt;&quot; &amp; · Cap two · Credit A &lt;script&gt;&quot; &amp; · Credit B");
    expect(html).not.toContain("<script>");
    // 3 images in 2 columns -> two rows inside the gallery figure
    const galleryFigure = html.match(/<figure[\s\S]*?<\/figure>/)?.[0] ?? "";
    expect(galleryFigure.match(/<tr>/g)).toHaveLength(2);
  });

  it("renders the web gallery as a 2/3-column grid with one deduplicated caption/credit line", () => {
    const block = galleryBlock({
      columns: 3,
      images: [
        galleryImage(1, { credit: "Shared credit" }),
        galleryImage(2, { credit: "Shared credit" }),
        galleryImage(3, { caption: "", credit: "Other credit" }),
      ],
    });
    const markup = renderToStaticMarkup(createElement(EditionBody, { blocks: [block] }));
    expect(markup).toContain("grid gap-2 grid-cols-3");
    expect(markup.match(/aspect-\[4\/3\] w-full rounded-md object-cover/g)).toHaveLength(3);
    expect(markup).toContain("Photo 1 alt");
    expect(markup).toContain("Photo 3 alt");
    expect(markup).toContain(
      "<figcaption class=\"mt-2 text-sm leading-relaxed text-muted\">Caption 1 · Caption 2 · Shared credit · Other credit</figcaption>",
    );
  });
});
