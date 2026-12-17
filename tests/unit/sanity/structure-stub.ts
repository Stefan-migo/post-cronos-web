import { structure } from "@/sanity/structure";

export interface StubNode {
  kind: "list" | "listItem" | "document" | "documentTypeList";
  title?: string;
  id?: string;
  items?: StubNode[];
  child?: StubNode;
  schemaType?: string;
  documentId?: string;
  ordering?: unknown;
}

/**
 * Recording builder used by the Studio structure tests: every chained method
 * stores its argument on the node and returns the same proxy.
 */
export function makeBuilder(node: StubNode): StubNode {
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

export function buildStructure(): StubNode {
  const stub = {
    list: () => makeBuilder({ kind: "list" }),
    listItem: () => makeBuilder({ kind: "listItem" }),
    document: () => makeBuilder({ kind: "document" }),
    documentTypeList: (typeName: string) =>
      makeBuilder({ kind: "documentTypeList", schemaType: typeName }),
  };
  return structure(stub as never, {} as never) as unknown as StubNode;
}
