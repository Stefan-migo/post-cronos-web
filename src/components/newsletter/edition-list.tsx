import type { NewsletterDocument } from "@/content/types";
import { EditionCards, formatEditionDate } from "./edition-cards";

export { formatEditionDate };

/**
 * Public archive (the white block of `/newsletter`). It only ever receives
 * editions that already passed the release gate, so an unreleased edition has
 * no link to hide. Each entry is the same cover card the landing features,
 * without the two-edition cap.
 */
export function EditionList({
  editions,
  titleAs = "h3",
  readLabel,
  emptyTitle,
  emptyBody,
}: {
  editions: readonly NewsletterDocument[];
  titleAs?: "h2" | "h3";
  readLabel?: string;
  emptyTitle?: string;
  emptyBody?: string;
}) {
  return (
    <EditionCards
      editions={editions}
      titleAs={titleAs}
      limit={editions.length}
      readLabel={readLabel}
      emptyTitle={emptyTitle}
      emptyBody={emptyBody}
    />
  );
}
