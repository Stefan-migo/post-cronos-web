import { defineField, defineType } from "sanity";

export const teamMember = defineType({
  name: "teamMember",
  title: "Integrante del equipo",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Nombre",
      type: "string",
      validation: (Rule) => Rule.required().max(100),
    }),
    defineField({
      name: "role",
      title: "Rol",
      type: "string",
      validation: (Rule) => Rule.max(160),
    }),
    defineField({
      name: "statement",
      title: "Declaración",
      type: "text",
      rows: 5,
      description:
        "Puede quedar vacía: el elemento no se muestra. La tarjeta se sigue girando mientras tenga sitio web o red social; solo no gira si no tiene declaración, ni sitio web, ni red social.",
      validation: (Rule) => Rule.max(700),
    }),
    defineField({
      name: "image",
      title: "Fotografía",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "imageAlt",
      title: "Texto alternativo de la fotografía",
      type: "string",
      validation: (Rule) => Rule.max(200),
    }),
    defineField({
      name: "cardRatio",
      title: "Proporción de la tarjeta",
      description: "Dos tamaños de tarjeta: retrato (3:4) y cuadrado (1:1).",
      type: "string",
      options: {
        list: [
          { title: "Retrato", value: "portrait" },
          { title: "Cuadrado", value: "square" },
        ],
        layout: "radio",
      },
      initialValue: "portrait",
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "websiteUrl",
      title: "Sitio web",
      type: "url",
      description: "URL completa del sitio personal (https).",
      validation: (Rule) => Rule.uri({ scheme: ["https"] }),
    }),
    defineField({
      name: "socialUrl",
      title: "Red social",
      type: "url",
      description: "URL completa del perfil público (https).",
      validation: (Rule) => Rule.uri({ scheme: ["https"] }),
    }),
    defineField({
      name: "featured",
      title: "Presentación destacada",
      type: "boolean",
      description:
        "Si está activo, la persona se muestra en la presentación destacada y se excluye de las tarjetas de la grilla. El documento se conserva.",
      initialValue: false,
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: "position",
      title: "Posición",
      type: "number",
      description:
        "Orden numérico de las tarjetas: menor primero, leído por filas de izquierda a derecha (fila 1: 1, 2, 3; fila 2: 4, 5, 6).",
      validation: (Rule) => Rule.required().integer().min(0),
    }),
  ],
});
