import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { sanityEnv } from "./env";
import { schemaTypes } from "./schemas";
import { structure } from "./structure";
import { sendEditionAction } from "./actions/send-edition";
import {
  cancelScheduledEditionAction,
  scheduleEditionAction,
} from "./actions/schedule-edition";

export default defineConfig({
  name: "Post-Cronos",
  title: "Post-Cronos",
  basePath: "/studio",
  projectId: sanityEnv.projectId ?? "",
  dataset: sanityEnv.dataset ?? "",
  apiVersion: sanityEnv.apiVersion,
  plugins: [
    structureTool({ structure }),
    visionTool({ defaultApiVersion: sanityEnv.apiVersion }),
  ],
  schema: {
    types: schemaTypes,
    templates: [
      {
        id: "processPhoto-room",
        title: "Foto de proceso de la sala",
        schemaType: "processPhoto",
        parameters: [{ name: "roomId", type: "string" }],
        value: ({ roomId }: { roomId?: string }) =>
          roomId ? { room: { _type: "reference", _ref: roomId } } : {},
      },
    ],
  },
  document: {
    actions: (previous, context) =>
      context.schemaType === "newsletterEdition"
        ? [...
            previous,
            scheduleEditionAction,
            sendEditionAction,
            cancelScheduledEditionAction,
          ]
        : previous,
  },
});
