import type { TeamDocument } from "@/content/types";

/**
 * Cards shown in the team grid, in the provider's editorial order (position
 * ascending). Featured members belong to the featured artist presentation, so
 * they never duplicate as cards.
 */
export function cardMembers(members: readonly TeamDocument[]): TeamDocument[] {
  return members.filter((member) => !member.content.featured);
}

/**
 * Whether the back of a card has anything to show: a statement or at least one
 * outbound link. Without it the card stays non-interactive, front only.
 */
export function hasBackContent(member: TeamDocument): boolean {
  return Boolean(
    member.content.statement.trim() ||
      member.content.websiteUrl?.trim() ||
      member.content.socialUrl?.trim(),
  );
}
