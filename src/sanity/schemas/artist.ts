import { defineField, defineType } from "sanity";

export const artist = defineType({
  name: "artist",
  title: "Artista (Hora French)",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Nombre",
      type: "string",
      validation: (Rule) => Rule.required().max(100),
    }),
    defineField({
      name: "bio",
      title: "Biografía",
      type: "text",
      rows: 8,
      validation: (Rule) => Rule.required().max(1800),
    }),
    defineField({
      name: "image",
      title: "Imagen",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "imageAlt",
      title: "Texto alternativo de la imagen",
      type: "string",
      validation: (Rule) => Rule.max(200),
    }),
    defineField({
      name: "websiteUrl",
      title: "Sitio web",
      type: "url",
      description: "URL completa del sitio de la artista (https).",
      validation: (Rule) => Rule.uri({ scheme: ["https"] }),
    }),
  ],
});
