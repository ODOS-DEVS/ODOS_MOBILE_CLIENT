import { useStore } from "@/hooks/useCommerce";

/**
 * Whether a provider is on vacation, and what they say about it. Their pages
 * stay open, but the API takes no new bookings until they are back.
 */
export function useProviderAway(storeId: string | null | undefined): { away: boolean; message: string | null } {
  const { store } = useStore({ storeId: storeId ?? undefined });
  const away = Boolean(store?.isOnVacation);
  return { away, message: away ? store?.vacationMessage?.trim() || null : null };
}
