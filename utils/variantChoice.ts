/**
 * Size and colour choice, with the website's rules (web_odos/libs/variant-choice.ts).
 *
 * An option is chosen for the shopper only when it is the only one. Choosing the
 * first of several is how people were sent a size they never picked.
 */
type Options = { sizes: string[]; colors: string[] };

export function initialOption(options: string[]): string | null {
  return options.length === 1 ? options[0] : null;
}

/** What still has to be chosen before this can go in the cart, as a button label, or null. In the order the page asks. */
export function missingChoice(product: Options, size: string | null, color: string | null): string | null {
  if (product.colors.length > 0 && !color) return "Select a colour";
  if (product.sizes.length > 0 && !size) return "Select a size";
  return null;
}

/** A quick add from a card can only work when there is nothing to choose. */
export function needsChoosing(product: Options): boolean {
  return product.sizes.length > 1 || product.colors.length > 1;
}

/** Trimmed and without blanks or repeats: a seller's list can hold both. */
export function cleanOptions(options?: (string | null)[] | null): string[] {
  return [...new Set((options ?? []).map((option) => option?.trim() ?? "").filter(Boolean))];
}
