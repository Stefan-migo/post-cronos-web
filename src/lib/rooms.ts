import type { RoomContent, SiteSettingsContent } from "@/content/types";

/**
 * Process-empty fallback (S4): a room page without a room-specific message
 * keeps the delivered copy. Editorial overrides live on each room document.
 */
export const DEFAULT_ROOM_PROCESS_EMPTY_MESSAGE =
  "La selección de fotografías todavía está siendo aprobada.";

type RoomProcessSource = Pick<
  RoomContent,
  "processTitle" | "processSubtitle" | "processEmptyMessage"
>;

function nonEmpty(value: string | undefined): string | undefined {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

/**
 * Display number of a room card or page (S4): the editable room number when
 * set, otherwise the current zero-padded 1-based editorial order.
 */
export function roomDisplayNumber(content: Pick<RoomContent, "number">, index: number): string {
  return nonEmpty(content.number) ?? String(index + 1).padStart(2, "0");
}

export function resolveRoomProcessCopy(
  room: RoomProcessSource,
  settings: Pick<SiteSettingsContent, "processTitle" | "processSubtitle">,
): { title: string; subtitle?: string; emptyMessage: string } {
  const title = nonEmpty(room.processTitle) ?? settings.processTitle;
  const subtitle = nonEmpty(room.processSubtitle) ?? nonEmpty(settings.processSubtitle);
  const emptyMessage = nonEmpty(room.processEmptyMessage) ?? DEFAULT_ROOM_PROCESS_EMPTY_MESSAGE;
  return { title, subtitle, emptyMessage };
}
