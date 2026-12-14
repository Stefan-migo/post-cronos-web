import { defineField, defineType } from "sanity";

export const siteSettings = defineType({
  name: "siteSettings",
  title: "Configuración del sitio",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Título del sitio",
      type: "string",
      validation: (Rule) => Rule.required().max(100),
    }),
    defineField({
      name: "contactEmail",
      title: "Email de contacto",
      type: "string",
      validation: (Rule) => Rule.required().max(254).email(),
    }),
    defineField({
      name: "instagramUrl",
      title: "Instagram",
      type: "url",
      description: "URL completa del perfil de Instagram (https).",
      validation: (Rule) => Rule.uri({ scheme: ["https"] }),
    }),
    defineField({
      name: "websiteUrl",
      title: "Sitio web",
      type: "url",
      description: "URL pública del sitio (https).",
      validation: (Rule) => Rule.required().uri({ scheme: ["https"] }),
    }),
    defineField({
      name: "footerCredit",
      title: "Crédito del pie de página",
      type: "text",
      rows: 2,
      validation: (Rule) => Rule.max(300),
    }),
    defineField({
      name: "processTitle",
      title: "Título de la sección Proceso",
      type: "string",
      validation: (Rule) => Rule.required().max(120),
    }),
    defineField({
      name: "processSubtitle",
      title: "Subtítulo de la sección Proceso",
      type: "text",
      rows: 3,
      validation: (Rule) => Rule.max(300),
    }),
    defineField({
      name: "roomNumberLabel",
      title: "Etiqueta de número de sala",
      description: "Prefijo del número de sala: «Sala» produce «Sala 01», «Sala 02»…",
      type: "string",
      validation: (Rule) => Rule.required().max(40),
    }),
    defineField({
      name: "teamSeoTitle",
      title: "Título SEO de La Escuadrona",
      type: "string",
      validation: (Rule) => Rule.required().max(70),
    }),
    defineField({
      name: "newsletterSeoTitle",
      title: "Título SEO del newsletter",
      type: "string",
      validation: (Rule) => Rule.required().max(70),
    }),
    defineField({
      name: "teamSeoDescription",
      title: "Descripción SEO de La Escuadrona",
      type: "text",
      rows: 3,
      validation: (Rule) => Rule.required().max(180),
    }),
    defineField({
      name: "newsletterSeoDescription",
      title: "Descripción SEO del newsletter",
      type: "text",
      rows: 3,
      validation: (Rule) => Rule.required().max(180),
    }),
  ],
});
