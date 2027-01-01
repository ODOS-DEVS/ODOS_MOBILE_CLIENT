/** What each seller screen last showed, so going back to it is instant. Keyed by person. */
export const sellerAnswers = new Map<string, { data: unknown; at: number }>();

export function clearSellerAnswers() {
  sellerAnswers.clear();
}
