import { visionTool } from "@sanity/vision";
import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { sanityEnv } from "./env";
import { schemaTypes } from "./schemas";
import { structure } from "./structure";
import { sendEditionAction } from "./actions/send-edition";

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
  schema: { types: schemaTypes },
  document: {
    actions: (previous, context) =>
      context.schemaType === "newsletterEdition"
        ? [...previous, sendEditionAction]
        : previous,
  },
});
