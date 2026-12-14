import type { CardRatio } from "@/content/schemas";

/**
 * Two card sizes only: `portrait` renders at 3:4 and everything else — square,
 * or the retired `landscape` value that older CMS documents still carry — falls
 * back to the square 1:1 card, so the Escuadrona grid never shows a card
 * shorter than the column width.
 */
export const PORTRAIT_ASPECT = "3 / 4";
export const SQUARE_ASPECT = "1 / 1";

export function cardAspectRatio(ratio: CardRatio | string): string {
  return ratio === "portrait" ? PORTRAIT_ASPECT : SQUARE_ASPECT;
}
