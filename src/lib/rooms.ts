import type { RoomContent, SiteSettingsContent } from "@/content/types";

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

export type RoomProcessMode = "hidden" | "text" | "single" | "carousel";

export interface RoomProcessView {
  visible: boolean;
  mode: RoomProcessMode;
  showHeading: boolean;
  showSubtitle: boolean;
  showMedia: boolean;
  showControls: boolean;
}

export interface RoomProcessViewInput {
  title?: string;
  subtitle?: string;
  /** Accepted for completeness but never rendered (S5 retires empty messages). */
  emptyMessage?: string;
  photoCount: number;
}

/**
 * Pure view model of the room process block (S5):
 * - 0 photos: hide the carousel and every residual container; hide the whole
 *   block when no useful title/subtitle remains.
 * - 1 photo: a single image without navigation controls.
 * - 2+ photos: a carousel with previous/next controls, keyboard and swipe.
 */
export function resolveRoomProcessView(input: RoomProcessViewInput): RoomProcessView {
  const showHeading = Boolean(nonEmpty(input.title));
  const showSubtitle = Boolean(nonEmpty(input.subtitle));
  const photoCount = Number.isFinite(input.photoCount)
    ? Math.max(0, Math.floor(input.photoCount))
    : 0;

  if (photoCount === 0) {
    if (!showHeading && !showSubtitle) {
      return {
        visible: false,
        mode: "hidden",
        showHeading: false,
        showSubtitle: false,
        showMedia: false,
        showControls: false,
      };
    }
    return {
      visible: true,
      mode: "text",
      showHeading,
      showSubtitle,
      showMedia: false,
      showControls: false,
    };
  }

  if (photoCount === 1) {
    return {
      visible: true,
      mode: "single",
      showHeading,
      showSubtitle,
      showMedia: true,
      showControls: false,
    };
  }

  return {
    visible: true,
    mode: "carousel",
    showHeading,
    showSubtitle,
    showMedia: true,
    showControls: true,
  };
}
