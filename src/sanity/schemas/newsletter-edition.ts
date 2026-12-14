import { defineArrayMember, defineField, defineType } from "sanity";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const newsletterEdition = defineType({
  name: "newsletterEdition",
  title: "Edición del newsletter",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Título",
      type: "string",
      validation: (Rule) => Rule.required().max(140),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      description: "Identificador de la URL: minúsculas, números y guiones simples.",
      options: {
        source: "title",
        maxLength: 120,
        slugify: (input) =>
          input
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 120),
      },
      validation: (Rule) =>
        Rule.required().custom((value) => {
          const current = value?.current;
          if (!current) return "El slug es obligatorio.";
          if (current.length > 120) return "El slug admite hasta 120 caracteres.";
          if (!SLUG_PATTERN.test(current)) {
            return "Usá solo minúsculas, números y guiones simples.";
          }
          return true;
        }),
    }),
    defineField({
      name: "excerpt",
      title: "Resumen",
      type: "text",
      rows: 3,
      validation: (Rule) => Rule.required().max(400),
    }),
    defineField({
      name: "cover",
      title: "Portada",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "coverAlt",
      title: "Texto alternativo de la portada",
      type: "string",
      validation: (Rule) =>
        Rule.max(240).custom((coverAlt, context) => {
          const hasCover = Boolean(
            (context.document as { cover?: unknown } | undefined)?.cover,
          );
          const hasAlt = typeof coverAlt === "string" && coverAlt.trim().length > 0;
          if (hasCover && !hasAlt) {
            return "El texto alternativo es obligatorio cuando hay una portada.";
          }
          return true;
        }),
    }),
    defineField({
      name: "releasedAt",
      title: "Fecha de liberación",
      type: "datetime",
      description: "Una edición con fecha futura no se muestra en el sitio hasta ese momento.",
    }),
    defineField({
      name: "sendRequestedAt",
      title: "Envío solicitado",
      type: "datetime",
      readOnly: true,
      description: "Lo registra la acción «Enviar edición»; autoriza el envío server-side",
    }),
    defineField({
      name: "sentAt",
      title: "Fecha de envío",
      type: "datetime",
      readOnly: true,
      description: "Lo sella el envío; no se edita a mano",
    }),
    defineField({
      name: "seoTitle",
      title: "Título SEO",
      type: "string",
      validation: (Rule) => Rule.required().max(70),
    }),
    defineField({
      name: "seoDescription",
      title: "Descripción SEO",
      type: "string",
      validation: (Rule) => Rule.required().max(180),
    }),
    defineField({
      name: "body",
      title: "Cuerpo",
      type: "array",
      of: [
        defineArrayMember({
          type: "block",
          title: "Texto",
          styles: [
            { title: "Párrafo", value: "normal" },
            { title: "Título 2", value: "h2" },
            { title: "Título 3", value: "h3" },
          ],
          lists: [
            { title: "Lista con viñetas", value: "bullet" },
            { title: "Lista numerada", value: "number" },
          ],
          marks: {
            decorators: [
              { title: "Negrita", value: "strong" },
              { title: "Cursiva", value: "em" },
            ],
            annotations: [],
          },
        }),
        defineArrayMember({
          type: "image",
          name: "newsletterImage",
          title: "Imagen del cuerpo",
          options: { hotspot: true },
          fields: [
            defineField({
              name: "alt",
              title: "Texto alternativo",
              type: "string",
              validation: (Rule) => Rule.required().max(240),
            }),
            defineField({
              name: "caption",
              title: "Epígrafe",
              type: "string",
              validation: (Rule) => Rule.max(300),
            }),
            defineField({
              name: "credit",
              title: "Crédito",
              type: "string",
              validation: (Rule) => Rule.required().max(160),
            }),
          ],
        }),
      ],
      validation: (Rule) => Rule.required().min(1).max(120),
    }),
  ],
});
