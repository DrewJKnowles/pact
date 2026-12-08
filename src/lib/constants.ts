export const SESSION_COOKIE = "pact_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export const REACTION_KINDS = [
  { id: "with-you", label: "With you" },
  { id: "strong", label: "Strong" },
  { id: "noted", label: "Noted" },
] as const;

export type ReactionKind = (typeof REACTION_KINDS)[number]["id"];

export function appTimeZone(): string {
  return process.env.APP_TIMEZONE?.trim() || "America/Vancouver";
}

export function isReactionKind(value: string): value is ReactionKind {
  return REACTION_KINDS.some((kind) => kind.id === value);
}
