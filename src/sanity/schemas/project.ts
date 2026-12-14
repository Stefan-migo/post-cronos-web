import { defineField, defineType } from "sanity";

export const project = defineType({
  name: "project",
  title: "Proyecto",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Título",
      type: "string",
      validation: (Rule) => Rule.required().max(120),
    }),
    defineField({
      name: "description",
      title: "Descripción",
      type: "text",
      rows: 6,
      validation: (Rule) => Rule.required().max(2000),
    }),
    defineField({
      name: "venue",
      title: "Sede",
      type: "string",
      validation: (Rule) => Rule.max(160),
    }),
    defineField({
      name: "venueCaption",
      title: "Etiqueta de la sede",
      type: "string",
      validation: (Rule) => Rule.required().max(60),
    }),
    defineField({
      name: "dateLabel",
      title: "Fecha",
      type: "string",
      validation: (Rule) => Rule.max(120),
    }),
    defineField({
      name: "dateCaption",
      title: "Etiqueta de la fecha",
      type: "string",
      validation: (Rule) => Rule.required().max(60),
    }),
    defineField({
      name: "visitInfo",
      title: "Información de visita",
      type: "text",
      rows: 3,
      validation: (Rule) => Rule.max(600),
    }),
    defineField({
      name: "quote",
      title: "Cita",
      type: "string",
      validation: (Rule) => Rule.max(240),
    }),
    defineField({
      name: "quoteSource",
      title: "Autoría de la cita",
      type: "string",
      validation: (Rule) => Rule.max(120),
    }),
    defineField({
      name: "closingLine",
      title: "Frase de cierre",
      type: "string",
      validation: (Rule) => Rule.max(160),
    }),
    defineField({
      name: "journeyImage",
      title: "Imagen del recorrido",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "journeyImageAlt",
      title: "Texto alternativo de la imagen del recorrido",
      type: "string",
      validation: (Rule) => Rule.max(240),
    }),
    defineField({
      name: "sectionImage",
      title: "Imagen de la sección",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "sectionImageAlt",
      title: "Texto alternativo de la imagen de la sección",
      type: "string",
      validation: (Rule) => Rule.max(240),
    }),
  ],
});
