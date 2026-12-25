import type {
  ProcessPhotoDocument,
  RoomContent,
  SiteSettingsContent,
} from "@/content/types";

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

/**
 * Editable process copy of one room (S5). The title keeps the site-wide
 * functional label as fallback, but the subtitle belongs to the room only:
 * a blank room subtitle stays empty instead of resurfacing the global value.
 * `processEmptyMessage` is returned only when the room defines one; there is
 * no default message (construction/pending-approval copy is retired).
 */
export function resolveRoomProcessCopy(
  room: RoomProcessSource,
  settings: Pick<SiteSettingsContent, "processTitle" | "processSubtitle">,
): { title: string; subtitle?: string; emptyMessage?: string } {
  const title = nonEmpty(room.processTitle) ?? settings.processTitle;
  const subtitle = nonEmpty(room.processSubtitle);
  const emptyMessage = nonEmpty(room.processEmptyMessage);
  return { title, subtitle, emptyMessage };
}

export type RoomProcessSectionMode = "hidden" | "single" | "gallery";

export interface RoomProcessSection {
  visible: boolean;
  mode: RoomProcessSectionMode;
  photos: ProcessPhotoDocument[];
  title: string;
  subtitle?: string;
}

export interface RoomProcessSectionInput {
  room: Pick<
    RoomContent,
    "showProcess" | "processTitle" | "processSubtitle" | "processEmptyMessage"
  >;
  settings: Pick<SiteSettingsContent, "processTitle" | "processSubtitle">;
  photos: readonly ProcessPhotoDocument[];
}

/**
 * Process section of a room page (S15):
 * - the Studio toggle `showProcess` hides the whole section when off, without
 *   deleting the photographs;
 * - with zero photographs the block is hidden entirely (no lone heading);
 * - one photograph renders as a single image without controls;
 * - two or more render the shared gallery used by La Escuadrona.
 */
export function resolveRoomProcessSection({
  room,
  settings,
  photos,
}: RoomProcessSectionInput): RoomProcessSection {
  const copy = resolveRoomProcessCopy(room, settings);
  const sectionPhotos = [...photos];
  const enabled = room.showProcess !== false;

  if (!enabled || sectionPhotos.length === 0) {
    return {
      visible: false,
      mode: "hidden",
      photos: [],
      title: copy.title,
      subtitle: copy.subtitle,
    };
  }

  return {
    visible: true,
    mode: sectionPhotos.length === 1 ? "single" : "gallery",
    photos: sectionPhotos,
    title: copy.title,
    subtitle: copy.subtitle,
  };
}
