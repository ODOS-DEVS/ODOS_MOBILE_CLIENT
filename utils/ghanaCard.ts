/**
 * A Ghana Card number is printed on the card as `GHA-123456789-0`: the fixed
 * `GHA` prefix, nine digits, then a single check digit.
 *
 * Only the ten digits are ever taken from what someone types -- the prefix and
 * both hyphens are supplied here. That means pasting `GHA-123456789-0`,
 * `GHA 123456789 0` or a bare `1234567890` all land on the same stored value,
 * and typing a stray letter cannot wipe digits already entered.
 *
 * Mirrors `GhanaCardField` on the web and `normalise_ghana_card_number` in the
 * backend, which accepts any ten digits and stores the printed form. The server
 * is the authority; this exists so someone is told before they submit rather
 * than by a 422.
 */

export const GHANA_CARD_DIGITS = 10;

/** Just the digits, capped at ten. A paste with a long tail loses the tail. */
export function ghanaCardDigits(value: string): string {
  return (value ?? "").replace(/\D/g, "").slice(0, GHANA_CARD_DIGITS);
}

/**
 * What the field shows: the digits, with the second hyphen appearing once the
 * tenth is reached. The `GHA-` prefix is drawn beside the input, not typed.
 */
export function visibleGhanaCardDigits(value: string): string {
  const digits = ghanaCardDigits(value);
  if (digits.length <= 9) {
    return digits;
  }
  return `${digits.slice(0, 9)}-${digits.slice(9)}`;
}

/** The value to store and submit, in the form printed on the card. */
export function formatGhanaCard(value: string): string {
  const digits = ghanaCardDigits(value);
  if (!digits) {
    return "";
  }
  return `GHA-${digits.slice(0, 9)}${digits.length > 9 ? `-${digits.slice(9)}` : ""}`;
}

export function isCompleteGhanaCard(value: string): boolean {
  return ghanaCardDigits(value).length === GHANA_CARD_DIGITS;
}

/**
 * What to tell someone who has started but not finished.
 *
 * Counts down the digits remaining rather than restating a format they are
 * already halfway through. Never echoes what was entered: this is identity data
 * and the message can reach logs.
 */
export function ghanaCardError(value: string): string | undefined {
  const digits = ghanaCardDigits(value);
  if (digits.length === 0 || digits.length === GHANA_CARD_DIGITS) {
    return undefined;
  }
  const remaining = GHANA_CARD_DIGITS - digits.length;
  return `${remaining} more ${remaining === 1 ? "digit" : "digits"} to go.`;
}
