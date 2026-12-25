import { defineField, defineType } from "sanity";
import { prepareRoomPreview } from "../room-preview";

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const room = defineType({
  name: "room",
  title: "Sala",
  type: "document",
  groups: [
    { name: "portada", title: "Portada" },
    { name: "proceso", title: "Proceso" },
    { name: "orden", title: "Orden" },
  ],
  preview: {
    select: { title: "title", slug: "slug.current" },
    prepare: prepareRoomPreview,
  },
  fields: [
    defineField({
      name: "title",
      title: "Título",
      type: "string",
      group: "portada",
      validation: (Rule) => Rule.required().max(100),
    }),
    defineField({
      name: "number",
      title: "Número de sala",
      type: "string",
      description:
        "Número corto de la sala, por ejemplo «01». Si queda vacío, se usa el número de orden de la sala.",
      group: "portada",
      validation: (Rule) => Rule.max(12),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      group: "portada",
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
      group: "portada",
      validation: (Rule) => Rule.max(600),
    }),
    defineField({
      name: "image",
      title: "Imagen",
      type: "image",
      group: "portada",
      options: { hotspot: true },
    }),
    defineField({
      name: "imageAlt",
      title: "Texto alternativo de la imagen",
      type: "string",
      group: "portada",
      validation: (Rule) => Rule.max(240),
    }),
    defineField({
      name: "processTitle",
      title: "Título de la sección Proceso",
      type: "string",
      description:
        "Si queda vacío, se usa el título global de Configuración del sitio > processTitle.",
      group: "proceso",
      validation: (Rule) => Rule.max(120),
    }),
    defineField({
      name: "processSubtitle",
      title: "Subtítulo de la sección Proceso",
      type: "text",
      rows: 2,
      description:
        "Puede quedar vacío: el subtítulo no se muestra y no se reemplaza por el subtítulo global.",
      group: "proceso",
      validation: (Rule) => Rule.max(300),
    }),
    defineField({
      name: "processEmptyMessage",
      title: "Mensaje cuando no hay fotografías",
      type: "text",
      rows: 2,
      description:
        "Puede quedar vacío: el elemento no se muestra.",
      group: "proceso",
      validation: (Rule) => Rule.max(300),
    }),
    defineField({
      name: "showProcess",
      title: "Mostrar carrusel del proceso",
      type: "boolean",
      initialValue: true,
      description:
        "Si se desactiva, se oculta toda la sección de proceso de esta sala sin borrar las fotografías cargadas.",
      group: "proceso",
    }),
    defineField({
      name: "position",
      title: "Posición",
      type: "number",
      description: "Orden en que aparece la sala (menor primero).",
      group: "orden",
      validation: (Rule) => Rule.required().integer().min(0),
    }),
  ],
});
