import { defineField, defineType } from "sanity";

export const newsletterPage = defineType({
  name: "newsletterPage",
  title: "Página del newsletter",
  type: "document",
  fields: [
    defineField({
      name: "heading",
      title: "Título",
      type: "string",
      validation: (Rule) => Rule.required().max(140),
    }),
    defineField({
      name: "intro",
      title: "Introducción",
      type: "text",
      rows: 4,
      validation: (Rule) => Rule.required().max(400),
    }),
    defineField({
      name: "note",
      title: "Nota de confirmación",
      type: "text",
      rows: 4,
      validation: (Rule) => Rule.required().max(400),
    }),
    defineField({
      name: "archiveTitle",
      title: "Título del archivo",
      type: "string",
      validation: (Rule) => Rule.required().max(80),
    }),
    defineField({
      name: "editionBackLabel",
      title: "Texto del botón para volver",
      type: "string",
      validation: (Rule) => Rule.required().max(80),
    }),
    defineField({
      name: "editionContinueLabel",
      title: "Texto del botón para continuar",
      type: "string",
      validation: (Rule) => Rule.required().max(80),
    }),
    defineField({
      name: "editionClosingNote",
      title: "Nota de cierre de la edición",
      type: "text",
      rows: 3,
      validation: (Rule) => Rule.required().max(300),
    }),
    defineField({
      name: "editionManagePrompt",
      title: "Indicación para gestionar la suscripción",
      type: "string",
      validation: (Rule) => Rule.required().max(120),
    }),
    defineField({
      name: "editionManageLabel",
      title: "Texto del enlace de gestión",
      type: "string",
      validation: (Rule) => Rule.required().max(120),
    }),
  ],
});
