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
      description:
        "Cuándo la edición se hace pública en el sitio. Tiene que ser igual o posterior a la fecha de envío programada; si al enviar ya pasó, se ajusta a la hora del envío.",
    }),
    defineField({
      name: "sendAt",
      title: "Fecha de envío programada",
      type: "datetime",
      description:
        "Cuándo el cron publica la edición (si está en borrador) y la envía a los suscriptores. Usá la acción «Programar edición» para sellar la solicitud.",
    }),
    defineField({
      name: "sendRequestedAt",
      title: "Envío solicitado",
      type: "datetime",
      readOnly: true,
      description:
        "Lo registra la acción «Enviar edición» o «Programar edición»; autoriza el envío server-side",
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
              title: "Crédito (opcional)",
              type: "string",
              description: "Opcional; si lo dejás vacío no se muestra línea de crédito.",
              validation: (Rule) => Rule.max(160),
            }),
          ],
        }),
        defineArrayMember({
          type: "object",
          name: "newsletterGallery",
          title: "Galería de imágenes (2 o 3 columnas)",
          description:
            "Fila de fotografías en 2 o 3 columnas, como en la edición original. Elegí entre 2 y 9 imágenes y ordenalas arrastrándolas.",
          fields: [
            defineField({
              name: "columns",
              title: "Columnas",
              type: "string",
              description: "Cantidad de columnas por fila en el sitio y en el correo.",
              options: {
                list: [
                  { title: "2 columnas", value: "2" },
                  { title: "3 columnas", value: "3" },
                ],
                layout: "radio",
              },
              initialValue: "3",
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: "images",
              title: "Imágenes",
              type: "array",
              description: "Entre 2 y 9 fotos, en el orden en que deben aparecer.",
              of: [
                defineArrayMember({
                  type: "image",
                  name: "newsletterGalleryImage",
                  options: { hotspot: true },
                  fields: [
                    defineField({
                      name: "alt",
                      title: "Texto alternativo",
                      type: "string",
                      description: "Describe la foto para lectores de pantalla.",
                      validation: (Rule) => Rule.required().max(240),
                    }),
                    defineField({
                      name: "caption",
                      title: "Epígrafe",
                      type: "string",
                      description: "Opcional; se reúne en una sola línea debajo de la galería.",
                      validation: (Rule) => Rule.max(300),
                    }),
                    defineField({
                      name: "credit",
                      title: "Crédito (opcional)",
                      type: "string",
                      description: "Opcional; los créditos repetidos se muestran una sola vez.",
                      validation: (Rule) => Rule.max(160),
                    }),
                  ],
                }),
              ],
              validation: (Rule) => Rule.required().min(2).max(9),
            }),
          ],
          preview: {
            select: { columns: "columns", images: "images" },
            prepare: ({ columns, images }) => ({
              title: "Galería de imágenes",
              subtitle: `${columns ?? "3"} columnas · ${
                Array.isArray(images) ? images.length : 0
              } imágenes`,
            }),
          },
        }),
      ],
      validation: (Rule) => Rule.required().min(1).max(120),
    }),
  ],
});
