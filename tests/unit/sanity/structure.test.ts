import { describe, expect, it } from "vitest";
import { prepareRoomPreview, roomPreviewSubtitle } from "@/sanity/room-preview";
import { COLLECTION_TYPES, SINGLETON_IDS, structure } from "@/sanity/structure";

interface StubNode {
  kind: "list" | "listItem" | "document" | "documentTypeList";
  title?: string;
  id?: string;
  items?: StubNode[];
  child?: StubNode;
  schemaType?: string;
  documentId?: string;
  ordering?: unknown;
}

function makeBuilder(node: StubNode) {
  const methods: Record<string, (value: never) => unknown> = {
    title: (value: string) => {
      node.title = value;
      return proxy;
    },
    id: (value: string) => {
      node.id = value;
      return proxy;
    },
    items: (value: StubNode[]) => {
      node.items = value;
      return proxy;
    },
    child: (value: StubNode) => {
      node.child = value;
      return proxy;
    },
    schemaType: (value: string) => {
      node.schemaType = value;
      return proxy;
    },
    documentId: (value: string) => {
      node.documentId = value;
      return proxy;
    },
    defaultOrdering: (value: unknown) => {
      node.ordering = value;
      return proxy;
    },
  };
  const proxy: StubNode = new Proxy(node, {
    get(target, property: string) {
      if (property in target) return Reflect.get(target, property);
      if (property in methods) return methods[property];
      return undefined;
    },
  });
  return proxy;
}

function buildStructure(): StubNode {
  const stub = {
    list: () => makeBuilder({ kind: "list" }),
    listItem: () => makeBuilder({ kind: "listItem" }),
    document: () => makeBuilder({ kind: "document" }),
    documentTypeList: (typeName: string) =>
      makeBuilder({ kind: "documentTypeList", schemaType: typeName }),
  };
  return structure(stub as never, {} as never) as unknown as StubNode;
}

function item(root: StubNode, index: number): StubNode {
  const entry = root.items?.[index];
  if (!entry) throw new Error(`missing item ${index}`);
  return entry;
}

function assertStableListItemIds(node: StubNode): void {
  if (node.kind === "listItem") {
    expect(
      typeof node.id === "string" && node.id.length > 0,
      node.title ?? "(sin título)",
    ).toBe(true);
  }
  if (Array.isArray(node.items)) {
    for (const entry of node.items) assertStableListItemIds(entry);
  }
  if (node.child && typeof node.child === "object" && "kind" in node.child) {
    assertStableListItemIds(node.child);
  }
}

describe("Studio structure", () => {
  it("keeps the singleton ids and collection types exported unchanged", () => {
    expect(SINGLETON_IDS).toEqual({
      siteSettings: "site-settings",
      homePage: "home-page",
      project: "project-post-cronos",
      escuadronaPage: "escuadrona-page",
      newsletterPage: "newsletter-page",
      artist: "artist-hora-french",
    });
    expect(COLLECTION_TYPES).toEqual([
      "room",
      "teamMember",
      "processPhoto",
      "newsletterEdition",
    ]);
  });

  it("orders the top-level Contenido items by page path and gives every listItem an id", () => {
    const root = buildStructure();
    expect(root.kind).toBe("list");
    expect(root.title).toBe("Contenido");
    expect(root.items?.map((entry) => entry.title)).toEqual([
      "Landing page · /",
      "Salas · /salas",
      "La Escuadrona · /escuadrona",
      "Newsletter · /newsletter",
      "Configuración del sitio",
    ]);
    assertStableListItemIds(root);
  });

  it("nests the landing singleton forms under Landing page · /", () => {
    const root = buildStructure();
    const landing = item(root, 0);
    expect(landing.kind).toBe("listItem");
    expect(landing.child?.kind).toBe("list");
    expect(landing.child?.title).toBe("Landing page · /");
    expect(landing.child?.items?.map((entry) => entry.title)).toEqual([
      "Secciones de la landing",
      "¿Qué es Postcronos?",
    ]);

    const home = landing.child?.items?.[0];
    expect(home?.kind).toBe("listItem");
    expect(home?.child).toMatchObject({
      kind: "document",
      schemaType: "homePage",
      documentId: SINGLETON_IDS.homePage,
    });

    const project = landing.child?.items?.[1];
    expect(project?.kind).toBe("listItem");
    expect(project?.child).toMatchObject({
      kind: "document",
      schemaType: "project",
      documentId: SINGLETON_IDS.project,
    });
  });

  it("lists rooms ordered by position under Salas · /salas", () => {
    const root = buildStructure();
    const rooms = item(root, 1);
    expect(rooms.kind).toBe("listItem");
    expect(rooms.child).toMatchObject({
      kind: "documentTypeList",
      schemaType: "room",
      title: "Salas · /salas",
    });
    expect(rooms.child?.ordering).toEqual([{ field: "position", direction: "asc" }]);
  });

  it("nests the escuadrona singletons and collections", () => {
    const root = buildStructure();
    const escuadrona = item(root, 2);
    expect(escuadrona.kind).toBe("listItem");
    expect(escuadrona.child?.kind).toBe("list");
    expect(escuadrona.child?.title).toBe("La Escuadrona · /escuadrona");
    expect(escuadrona.child?.items?.map((entry) => entry.title)).toEqual([
      "Página de La Escuadrona · /escuadrona",
      "Artista: Hora French",
      "Equipo",
      "Fotos del proceso",
    ]);
    const children = escuadrona.child?.items ?? [];
    expect(children[0]?.child).toMatchObject({
      kind: "document",
      schemaType: "escuadronaPage",
      documentId: SINGLETON_IDS.escuadronaPage,
    });
    expect(children[1]?.child).toMatchObject({
      kind: "document",
      schemaType: "artist",
      documentId: SINGLETON_IDS.artist,
    });
    expect(children[2]?.kind).toBe("listItem");
    expect(children[2]?.child).toMatchObject({
      kind: "documentTypeList",
      schemaType: "teamMember",
      title: "Equipo",
    });
    expect(children[3]?.kind).toBe("listItem");
    expect(children[3]?.child).toMatchObject({
      kind: "documentTypeList",
      schemaType: "processPhoto",
      title: "Fotos del proceso",
    });
  });

  it("nests the newsletter page and editions", () => {
    const root = buildStructure();
    const newsletter = item(root, 3);
    expect(newsletter.kind).toBe("listItem");
    expect(newsletter.child?.kind).toBe("list");
    expect(newsletter.child?.title).toBe("Newsletter · /newsletter");
    expect(newsletter.child?.items?.map((entry) => entry.title)).toEqual([
      "Página del newsletter · /newsletter",
      "Ediciones del newsletter",
    ]);
    const children = newsletter.child?.items ?? [];
    expect(children[0]?.child).toMatchObject({
      kind: "document",
      schemaType: "newsletterPage",
      documentId: SINGLETON_IDS.newsletterPage,
    });
    expect(children[1]?.kind).toBe("listItem");
    expect(children[1]?.child).toMatchObject({
      kind: "documentTypeList",
      schemaType: "newsletterEdition",
      title: "Ediciones del newsletter",
    });
  });

  it("maps Configuración del sitio to the siteSettings singleton", () => {
    const root = buildStructure();
    const settings = item(root, 4);
    expect(settings.kind).toBe("listItem");
    expect(settings.child).toMatchObject({
      kind: "document",
      schemaType: "siteSettings",
      documentId: SINGLETON_IDS.siteSettings,
    });
  });
});

describe("room preview helper", () => {
  it("formats the room path as the preview subtitle", () => {
    expect(prepareRoomPreview({ title: "La distopía", slug: "la-distopia" })).toEqual({
      title: "La distopía",
      subtitle: "/salas/la-distopia",
    });
    expect(roomPreviewSubtitle("la-tienda-de-los-deseos")).toBe(
      "/salas/la-tienda-de-los-deseos",
    );
  });

  it("falls back when the slug is missing or empty", () => {
    expect(roomPreviewSubtitle(undefined)).toBe("/salas");
    expect(roomPreviewSubtitle("")).toBe("/salas");
    expect(prepareRoomPreview({ title: "Sala nueva" })).toEqual({
      title: "Sala nueva",
      subtitle: "/salas",
    });
    expect(prepareRoomPreview({ title: "Sala sin slug", slug: null })).toEqual({
      title: "Sala sin slug",
      subtitle: "/salas",
    });
  });
});
