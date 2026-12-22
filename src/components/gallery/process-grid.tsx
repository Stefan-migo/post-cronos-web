import type { ProcessPhotoDocument } from "@/content/types";
import { resolveRoomProcessView } from "@/lib/rooms";
import { RoomProcessCarousel } from "./room-process-carousel";

/**
 * Process block of a room page (S5). The pure view model decides what is
 * rendered:
 * - 0 photos: no carousel, no residual heading or empty container; the whole
 *   block disappears when there is no useful title/subtitle. Retired
 *   construction/pending-approval messages are never rendered.
 * - 1 photo: a single image without navigation controls.
 * - 2+ photos: the room process carousel.
 */
interface ProcessGridProps {
  photos: ProcessPhotoDocument[];
  title: string;
  subtitle?: string;
  emptyMessage?: string;
}

const PROCESS_HEADING_ID = "room-process-title";

export function ProcessGrid({ photos, title, subtitle, emptyMessage }: ProcessGridProps) {
  const view = resolveRoomProcessView({
    title,
    subtitle,
    emptyMessage,
    photoCount: photos.length,
  });

  if (!view.visible) return null;

  const heading =
    view.showHeading || view.showSubtitle ? (
      <div>
        {view.showHeading ? (
          <h2 id={PROCESS_HEADING_ID} className="display-md">
            {title}
          </h2>
        ) : null}
        {view.showSubtitle ? (
          <p
            className={
              view.showHeading
                ? "mt-3 max-w-xl text-starlight"
                : "max-w-xl text-starlight"
            }
          >
            {subtitle}
          </p>
        ) : null}
      </div>
    ) : null;

  if (view.mode === "text") {
    return (
      <section
        className="container-pc py-16"
        {...(view.showHeading ? { "aria-labelledby": PROCESS_HEADING_ID } : {})}
      >
        {heading}
      </section>
    );
  }

  return (
    <section
      className="container-pc py-16"
      {...(view.showHeading
        ? { "aria-labelledby": PROCESS_HEADING_ID }
        : { "aria-label": "Fotografías del proceso" })}
    >
      {heading}
      <div className={heading ? "mt-8" : undefined}>
        <RoomProcessCarousel
          photos={photos}
          label={view.showHeading ? title : undefined}
        />
      </div>
    </section>
  );
}
