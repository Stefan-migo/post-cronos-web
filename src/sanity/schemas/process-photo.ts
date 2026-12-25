import { defineField, defineType } from "sanity";

export const processPhoto = defineType({
  name: "processPhoto",
  title: "Foto del proceso",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Título",
      type: "string",
      validation: (Rule) => Rule.max(120),
    }),
    defineField({
      name: "image",
      title: "Fotografía",
      type: "image",
      options: { hotspot: true },
      validation: (Rule) => Rule.required().assetRequired(),
    }),
    defineField({
      name: "imageAlt",
      title: "Texto alternativo de la fotografía",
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
      validation: (Rule) => Rule.max(160),
    }),
    defineField({
      name: "room",
      title: "Sala",
      type: "reference",
      to: [{ type: "room" }],
      description:
        "Sala a la que pertenece esta foto. Sin sala, la foto aparece en el proceso de La Escuadrona.",
    }),
    defineField({
      name: "position",
      title: "Posición",
      type: "number",
      description: "Orden en que aparece la foto (menor primero).",
      validation: (Rule) => Rule.required().integer().min(0),
    }),
  ],
});
