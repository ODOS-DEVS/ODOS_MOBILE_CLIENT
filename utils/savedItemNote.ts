import { formatPrice } from "../components/ui/formatMoney";

export type SavedItemNote = { text: string; tone: "success" | "warning" | "danger" | "muted" };

type Live = { price?: number; stock?: number } | "gone" | undefined;

const LOW = 5;

/** What changed since this was saved, if anything did: gone, sold out, nearly gone, then the price. */
export function savedItemNote(live: Live, savedPrice?: number): SavedItemNote | null {
  if (!live) return null;
  if (live === "gone") return { text: "No longer available", tone: "danger" };
  if (live.stock === 0) return { text: "Out of stock", tone: "danger" };
  const { price, stock } = live;
  if (price !== undefined && savedPrice !== undefined && price < savedPrice) {
    return { text: `Down from ${formatPrice(savedPrice)} since you saved it`, tone: "success" };
  }
  if (stock !== undefined && stock > 0 && stock <= LOW) return { text: `Only ${stock} left`, tone: "warning" };
  if (price !== undefined && savedPrice !== undefined && price > savedPrice) {
    return { text: `Up from ${formatPrice(savedPrice)} since you saved it`, tone: "muted" };
  }
  return null;
}
