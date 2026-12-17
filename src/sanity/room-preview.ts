/**
 * Pure preview helpers for the `room` document. Kept outside `room.ts` so the
 * Studio list preview can be unit-tested without importing the `sanity` runtime.
 */
export interface RoomPreviewSelection {
  title?: string | null;
  slug?: string | null;
}

export interface RoomPreviewValue {
  title: string;
  subtitle: string;
}

/** Public path of a room document, shown as the Studio list preview subtitle. */
export function roomPreviewSubtitle(slug: string | null | undefined): string {
  const current = typeof slug === "string" ? slug.trim() : "";
  return current.length > 0 ? `/salas/${current}` : "/salas";
}

/** Sanity `preview.prepare` for rooms: title plus `/salas/<slug>` path. */
export function prepareRoomPreview(selection: RoomPreviewSelection): RoomPreviewValue {
  const title =
    typeof selection.title === "string" && selection.title.trim().length > 0
      ? selection.title.trim()
      : "Sala";
  return {
    title,
    subtitle: roomPreviewSubtitle(selection.slug),
  };
}
