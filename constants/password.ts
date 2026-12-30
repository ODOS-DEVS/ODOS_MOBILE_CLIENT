/**
 * What ODOS accepts as a password, for the app's own forms.
 *
 * Mirrors `app/core/password_policy.py` in ODOS_MOBILE_BACKEND, which is the
 * authority — this exists so a screen can say the same thing before a round
 * trip, not instead of one. Keep the two in step: a form that promises eight
 * while the server demands more fails after it is filled in.
 *
 *   under 12 characters -> all four character classes, 5+ distinct characters
 *   12 or more          -> length is doing the work, no composition rules
 *
 * One module rather than a length check copied into each screen, which is how
 * signup.tsx and createpassword.tsx both ended up hardcoding 12.
 */

/** Bcrypt truncates past 72 bytes, so a longer password is one the user cannot reproduce. */
export const PASSWORD_MAX = 72;

export const PASSWORD_MIN = 8;

/** At or above this, composition rules are dropped so a passphrase stays easy to type. */
export const PASSWORD_PASSPHRASE_LENGTH = 12;

/** `Aa1!Aa1!` has all four classes and four distinct characters — a 4-character password in disguise. */
const MIN_DISTINCT_SHORT = 5;

/** The shapes credential-stuffing lists are built from. */
const WEAK_PATTERNS = [
  /^password/i,
  /^passw0rd/i,
  /^letmein/i,
  /^welcome/i,
  /^qwerty/i,
  /^iloveyou/i,
  /^admin123/i,
  /^odos/i,
  /^ghana123/i,
  /^football/i,
  /^monkey12/i,
  /^abc123/i,
  /^0?1234567890/,
];

function joinPlainly(items: string[]): string {
  if (items.length === 1) return items[0];
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/**
 * The reason this password is unacceptable, or null when it is fine.
 *
 * Returns the message to show directly, so a screen does not have to compose
 * one and the wording cannot drift between screens.
 */
export function passwordRejectionReason(value: string): string | null {
  if (!value) return "Create a password.";

  if (value.length > PASSWORD_MAX) {
    return `Passwords are limited to ${PASSWORD_MAX} characters.`;
  }
  if (value.length < PASSWORD_MIN) {
    return `Password must be at least ${PASSWORD_MIN} characters.`;
  }
  if (WEAK_PATTERNS.some((pattern) => pattern.test(value.trim()))) {
    return "That password is one of the first an attacker tries. Please pick another.";
  }
  if (new Set(value).size <= 3) {
    return "That password repeats too few characters. Please pick another.";
  }

  // Short passwords only.
  if (value.length < PASSWORD_PASSPHRASE_LENGTH) {
    const missing: string[] = [];
    if (!/[a-z]/.test(value)) missing.push("a lower-case letter");
    if (!/[A-Z]/.test(value)) missing.push("a capital letter");
    if (!/[0-9]/.test(value)) missing.push("a number");
    if (!/[^a-zA-Z0-9]/.test(value)) missing.push("a symbol");
    if (missing.length > 0) {
      return `Passwords under ${PASSWORD_PASSPHRASE_LENGTH} characters need ${joinPlainly(missing)}.`;
    }
    if (new Set(value).size < MIN_DISTINCT_SHORT) {
      return `That password repeats too few characters. Please pick another, or use ${PASSWORD_PASSPHRASE_LENGTH} characters or more.`;
    }
  }

  return null;
}

/** The rules one by one, to tick off while someone types. Length alone is enough from twelve on. */
export function passwordChecks(value: string): { label: string; met: boolean }[] {
  const long = value.length >= PASSWORD_PASSPHRASE_LENGTH;
  return [
    { label: `At least ${PASSWORD_MIN} characters`, met: value.length >= PASSWORD_MIN },
    { label: "A capital and a small letter", met: long || (/[a-z]/.test(value) && /[A-Z]/.test(value)) },
    { label: "A number", met: long || /[0-9]/.test(value) },
    { label: "A symbol, such as ! or #", met: long || /[^a-zA-Z0-9]/.test(value) },
  ];
}
