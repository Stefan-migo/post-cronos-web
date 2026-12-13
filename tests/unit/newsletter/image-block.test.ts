import { describe, expect, it } from "vitest";
import { newsletterBlockSchema } from "@/content/schemas";
import { renderBlocksToText, renderNewsletterHtml } from "@/lib/newsletter/render";
import { fixtureNewsletters } from "@/content/seeds/fixtures";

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
  it("validates an image and rejects missing credit, blank alt, and invalid dimensions", () => {
    expect(newsletterBlockSchema.safeParse(image).success).toBe(true);
    const { credit: _credit, ...withoutCredit } = image;
    expect(newsletterBlockSchema.safeParse(withoutCredit).success).toBe(false);
    expect(newsletterBlockSchema.safeParse({ ...image, alt: "   " }).success).toBe(false);
    for (const dimension of [0, -1, 1.5]) {
      expect(newsletterBlockSchema.safeParse({ ...image, width: dimension }).success).toBe(false);
      expect(newsletterBlockSchema.safeParse({ ...image, height: dimension }).success).toBe(false);
    }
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
