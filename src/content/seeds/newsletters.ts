import type { NewsletterDocument } from "../types";

/**
 * Source: the edition published on Substack on 23 November 2026
 * (`postcronos.substack.com/p/post-cronos`), reproduced verbatim as web copy.
 *
 * Two deliberate omissions, both pending material that does not exist yet:
 * - the two inline photographs (the workshop door and the five-photo collage)
 *   are waiting for R2/media through post-cronos-cms, together with their
 *   mandatory credit. Add them as `image` blocks once the assets exist.
 * - the closing "Suscribite gratis" prompt is Substack chrome: this page renders
 *   its own subscription block, so repeating it would duplicate the call.
 *
 * `sentAt` records the Substack send that actually happened; the public release
 * is that same day because the edition was already public. Future editions will
 * separate both timestamps by 48 hours, which is the approved policy.
 */
export const newsletterSeeds: NewsletterDocument[] = [
  {
    id: "newsletter-edicion-01-mundos",
    schemaVersion: 1,
    slug: "edicion-01-mundos",
    publishedAt: "2026-11-23T12:00:00-03:00",
    content: {
      title: "#1: Mundos",
      excerpt:
        "La bitácora empieza en un taller de barrio obrero: un portón de chapa que dice «Escuadrona» y una manada de gente convocada por Hora French.",
      body: [
        {
          kind: "paragraph",
          text: "Día 0. Del lado de afuera, no hay mucho por decir. Es una calle de barrio obrero al 3280, una zona de galpones activos que están increíblemente silenciosos a esa hora de la siesta. No hay un cartel que diga nada, ni una señal que invite a pasar. Sí un timbre blanco, que suena fuerte, para anunciarse. Nada más.",
        },
        {
          kind: "paragraph",
          text: "Sobre el gran portón de chapa se leen algunas palabras, casi invisibles, marcadas a dedo, como cuando alguien pone en el vidrio de un auto “lavame, sucio”.",
        },
        {
          kind: "paragraph",
          text: "Dice “Escuadrona”, por ejemplo. Ya sabrán qué es.",
        },
        {
          kind: "paragraph",
          text: "La puerta del taller hace un chirrido incómodo, típico de puerta de taller (no aprenden más). Adentro hay un mundo, o varios: todos están a punto de ser creados. De allí nace parte de su belleza, y ni siquiera saben los mundos que serán mundos. ¿Lo saben?",
        },
        {
          kind: "paragraph",
          text: "Hora French sonríe de oreja a oreja, con casa nueva para que habiten sus criaturas, las nuestras, las de todos y todas.",
        },
        {
          kind: "paragraph",
          text: "Nadie cree realmente, bajo ese techo de chapa, que Hora sea consciente de la dimensión de esta apuesta que incluye espacios gigantes, artistas consagradas, jóvenes promesas, y una manada de personas del diseño industrial, la producción, la comunicación, la biología, las matemáticas.",
        },
        {
          kind: "paragraph",
          text: "Manada, sí. Hay algo animal en esto.",
        },
        {
          kind: "paragraph",
          text: "Toda esa gente que quizás nunca se cruzaría, se cruza únicamente convocada por Hora para crear algo nuevo, que podría sonar improbable y seguramente delirante, y que verá la luz en el Museo Evita Palacio Ferreyra en julio de 2027. Es cuestión de tiempo. Todo es cuestión de tiempo.",
        },
        {
          kind: "paragraph",
          text: "Post-Cronos.",
        },
        {
          kind: "paragraph",
          text: "No llegaremos a esa fecha señalada con obra terminada, eso seguro. Post-Cronos no tiene fecha de finalización. Con el taller empezando a funcionar como máquina creadora, el proyecto ya había mutado varias veces. Y seguirá mutando ahora, y después, cuando inauguremos.",
        },
      ],
      sentAt: "2026-11-23T12:00:00-03:00",
      releasedAt: "2026-11-23T12:00:00-03:00",
      seoTitle: "#1: Mundos — Bitácora de Post-Cronos",
      seoDescription:
        "Primera entrega de la bitácora del proceso: el taller, la Escuadrona y el futuro que se empieza a construir para julio de 2027 en el Palacio Ferreyra.",
    },
  },
];
