import { defineArrayMember, defineField, defineType } from "sanity";

export const escuadronaPage = defineType({
  name: "escuadronaPage",
  title: "Página de La Escuadrona",
  type: "document",
  groups: [
    { name: "portada", title: "Portada" },
    { name: "artista", title: "Artista" },
    { name: "equipo", title: "Equipo" },
    { name: "creditos", title: "Créditos" },
  ],
  fields: [
    defineField({
      name: "eyebrow",
      title: "Antetítulo",
      type: "string",
      description:
        "Puede quedar vacío: el antetítulo no se muestra.",
      group: "portada",
      validation: (Rule) => Rule.max(120),
    }),
    defineField({
      name: "heading",
      title: "Título",
      type: "string",
      group: "portada",
      validation: (Rule) => Rule.required().max(120),
    }),
    defineField({
      name: "intro",
      title: "Introducción",
      type: "text",
      rows: 4,
      description:
        "Puede quedar vacía: el bloque no se muestra.",
      group: "portada",
      validation: (Rule) => Rule.max(500),
    }),
    defineField({
      name: "artistRoleLabel",
      title: "Etiqueta del rol de la artista",
      type: "string",
      group: "artista",
      validation: (Rule) => Rule.required().max(120),
    }),
    defineField({
      name: "teamGridTitle",
      title: "Título de la grilla del equipo",
      type: "string",
      group: "equipo",
      validation: (Rule) => Rule.max(160),
    }),
    defineField({
      name: "creditsTitle",
      title: "Título de los créditos",
      type: "string",
      group: "creditos",
      validation: (Rule) => Rule.max(120),
    }),
    defineField({
      name: "backgroundImage",
      title: "Imagen de fondo",
      type: "image",
      group: "portada",
      options: { hotspot: true },
    }),
    defineField({
      name: "backgroundAlt",
      title: "Texto alternativo de la imagen de fondo",
      type: "string",
      group: "portada",
      validation: (Rule) => Rule.max(240),
    }),
    defineField({
      name: "credits",
      title: "Créditos",
      description: "Arrastrá los grupos para definir el orden en que se muestran.",
      type: "array",
      group: "creditos",
      of: [
        defineArrayMember({
          type: "object",
          name: "creditGroup",
          title: "Grupo de créditos",
          fields: [
            defineField({
              name: "label",
              title: "Etiqueta",
              type: "string",
              validation: (Rule) => Rule.required().max(160),
            }),
            defineField({
              name: "people",
              title: "Personas",
              type: "array",
              of: [
                defineArrayMember({
                  type: "string",
                  validation: (Rule) => Rule.required().min(1).max(200),
                }),
              ],
              validation: (Rule) => Rule.required().min(1).max(20),
            }),
            defineField({
              name: "note",
              title: "Nota",
              type: "string",
              validation: (Rule) => Rule.max(300),
            }),
          ],
        }),
      ],
      validation: (Rule) => Rule.required().min(1).max(60),
    }),
  ],
});
