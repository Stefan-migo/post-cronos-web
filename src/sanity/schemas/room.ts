import { defineField, defineType } from "sanity";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const room = defineType({
  name: "room",
  title: "Sala",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Título",
      type: "string",
      validation: (Rule) => Rule.required().max(100),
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
      name: "summary",
      title: "Resumen",
      type: "text",
      rows: 5,
      validation: (Rule) => Rule.required().max(600),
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
      validation: (Rule) => Rule.max(240),
    }),
    defineField({
      name: "position",
      title: "Posición",
      type: "number",
      description: "Orden en que aparece la sala (menor primero).",
      validation: (Rule) => Rule.required().integer().min(0),
    }),
  ],
});
