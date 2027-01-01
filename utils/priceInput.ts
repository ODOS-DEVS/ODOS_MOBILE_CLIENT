/**
 * Reading a cedi amount as it is typed, with the website's rules
 * (web_odos/libs/price-input.ts).
 *
 * The text stays exactly as typed until it is read. Turning it into a number on
 * every keystroke is what made "150.50" save as 15050: "150." became 150 and the
 * next digits joined on the end.
 *
 * A comma only ever separates thousands, never pesewas.
 */
export type PriceEdit = {
  /** What the field should now hold. */
  value: string;
  /** Why the keystroke was refused, or null if it was accepted. */
  notice: string | null;
};

/** What the text in a price field amounts to. */
export type ParsedCedis = {
  /** The amount, or null if the field is empty or not a clear amount. */
  amount: number | null;
  /** The amount as plain text for the form ("1500.50"), or "" when there is none. */
  canonical: string;
  /** Why the text is not an amount, or null if it is one (or empty). */
  problem: string | null;
};

const PLAIN = /^\d*\.?\d*$/;
const GROUPED = /^\d{1,3}(,\d{3})+(\.\d*)?$/;

/** Reads the field's text. Never guesses: anything ambiguous gives no amount. */
export function parseCedis(text: string): ParsedCedis {
  const typed = text.trim();
  const none = (problem: string | null): ParsedCedis => ({ amount: null, canonical: "", problem });
  if (typed === "") return none(null);

  let plain: string;
  if (PLAIN.test(typed)) plain = typed;
  else if (GROUPED.test(typed)) plain = typed.replace(/,/g, "");
  else if (/^\d+,\d{1,2}$/.test(typed)) {
    return none(`Use a point for pesewas, e.g. ${typed.replace(",", ".")}. Commas only separate thousands, as in 1,500.`);
  } else if (/^[\d.,]+$/.test(typed)) {
    return none("Commas only separate thousands, as in 1,500 or 12,000.50.");
  } else return none("Numbers only, e.g. 1,500 or 1500.50.");

  if (plain === ".") return none("Enter an amount, e.g. 150 or 150.50.");
  const [, decimals = ""] = plain.split(".");
  if (decimals.length > 2) return none("Use at most two decimal places, e.g. 150.50.");
  const amount = Number(plain);
  if (!Number.isFinite(amount)) return none("Enter an amount, e.g. 150 or 150.50.");
  return { amount, canonical: String(Math.round(amount * 100) / 100), problem: null };
}

/**
 * Filters one change to the field. The text is kept as typed — commas
 * included — unless it can never become an amount, in which case the field
 * keeps its previous text and the notice says why.
 */
export function editCedis(previous: string, raw: string): PriceEdit {
  const typed = raw.trim();
  if (typed === "") return { value: "", notice: null };
  if (!/^[\d.,]+$/.test(typed)) return { value: previous, notice: "Numbers only, e.g. 1,500 or 1500.50." };
  if ((typed.match(/\./g) ?? []).length > 1) return { value: previous, notice: "Only one decimal point, e.g. 1500.50." };
  const decimals = typed.includes(".") ? typed.slice(typed.indexOf(".") + 1) : "";
  if (decimals.includes(",")) return { value: previous, notice: "Commas go before the decimal point, as in 1,500.50." };
  if (decimals.length > 2) return { value: previous, notice: "Use at most two decimal places, e.g. 150.50." };
  return { value: raw, notice: null };
}

/** An amount as the API takes it: text with at most two decimals, so 150.50 stays 150.50. */
export function cedisWire(value: number): string {
  return String(Math.round(value * 100) / 100);
}

/** A limit that may be left blank ("no limit"). Zero and text also mean no limit: the API starts at 1. */
export function optionalCount(text: string): number | null {
  const count = Number(text.trim());
  return text.trim() && Number.isInteger(count) && count >= 1 ? count : null;
}

/** An amount that may be left blank. */
export function optionalCedis(text: string): number | null {
  return parseCedis(text).amount;
}
