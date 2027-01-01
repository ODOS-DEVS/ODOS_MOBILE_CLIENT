import { apiFetch, apiJson } from "@/services/apiClient";
import {
  toBooking,
  toCategory,
  toDetail,
  toDispute,
  toQuotation,
  toSharedFile,
  toSummary,
  type Raw,
} from "@/services/serviceWire";
import type {
  BookingDraft,
  BookingHold,
  BookingQuote,
  BookingSlot,
  PublicTeamMember,
  ServiceReview,
  ServiceSearch,
} from "@/types/service";
import { appendPickedFile, type PickedFile } from "@/utils/sellerFiles";

/**
 * Services as a shopper uses them: finding one, booking or asking for a price,
 * paying, and settling the work. Quotes and disputes are read and answered by
 * both sides, so the seller's pages use those from here too.
 */

const enc = encodeURIComponent;
const post = (accessToken: string, json?: unknown) => ({ method: "POST", accessToken, ...(json === undefined ? null : { json }) });

export async function fetchServiceCategories() {
  const rows = (await apiJson<Raw[]>("/services/categories")).map(toCategory);
  return rows.sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title));
}

export type Page<T> = { items: T[]; total: number; hasMore: boolean };
const toPage = <T>(raw: Raw, map: (row: Raw) => T): Page<T> => ({
  items: (raw.items ?? []).map(map),
  total: raw.total ?? 0,
  hasMore: Boolean(raw.has_more),
});

export async function searchServices(search: ServiceSearch = {}, page: { limit?: number; offset?: number } = {}) {
  const raw = await apiJson<Raw>("/services/search", {
    query: {
      q: search.q?.trim() || undefined,
      category_id: search.categoryId,
      store_id: search.storeId,
      city: search.city?.trim() || undefined,
      min_price: search.minPrice,
      max_price: search.maxPrice,
      min_rating: search.minRating,
      location_mode: search.locationMode,
      booking_type: search.bookingType,
      sort: search.sort,
      limit: page.limit ?? 24,
      offset: page.offset ?? 0,
    },
  });
  return toPage(raw, toSummary);
}

export async function fetchService(serviceId: string) {
  return toDetail(await apiJson<Raw>(`/services/${enc(serviceId)}`));
}

export async function fetchServiceReviews(serviceId: string, page: { limit?: number; offset?: number }, accessToken?: string | null) {
  const raw = await apiJson<Raw>(`/services/${enc(serviceId)}/reviews`, { accessToken, query: { limit: 6, ...page } });
  return toPage(raw, (row): ServiceReview => ({
    id: row.id,
    rating: row.rating,
    comment: row.comment ?? null,
    providerResponse: row.provider_response ?? null,
    reviewerName: row.reviewer_name,
    createdAt: row.created_at,
  }));
}

export async function fetchStoreTeam(storeId: string): Promise<PublicTeamMember[]> {
  const rows = await apiJson<Raw[]>(`/services/stores/${enc(storeId)}/team`);
  return rows.map((row) => ({
    id: row.id,
    fullName: row.full_name,
    roleTitle: row.role_title ?? null,
    avatarUrl: row.avatar_url ?? null,
    specialties: row.specialties ?? [],
  }));
}

/** Free times on one day. None means the provider is full or closed, not that something failed. */
export async function fetchSlots(serviceId: string, day: string, draft: BookingDraft = {}): Promise<BookingSlot[]> {
  const params = new URLSearchParams({ day });
  if (draft.packageId) params.set("package_id", draft.packageId);
  if (draft.hours) params.set("hours", String(draft.hours));
  // Two of the same extra take twice as long, so it is named twice.
  for (const { addonId, quantity } of draft.addons ?? []) {
    for (let count = 0; count < quantity; count += 1) params.append("addon_ids", addonId);
  }
  const rows = await apiJson<Raw[]>(`/services/${enc(serviceId)}/slots?${params.toString()}`);
  return rows.map((row) => ({ startAt: row.start_at, endAt: row.end_at }));
}

const draftBody = (draft: BookingDraft) => ({
  package_id: draft.packageId ?? null,
  addons: (draft.addons ?? []).map((addon) => ({ addon_id: addon.addonId, quantity: addon.quantity })),
  start_at: draft.startAt ?? null,
  location_mode: draft.locationMode ?? null,
  location_address: draft.locationAddress?.trim() || null,
  location_city: draft.locationCity?.trim() || null,
  customer_note: draft.customerNote?.trim() || null,
  hours: draft.hours ?? null,
});

export async function quoteBooking(serviceId: string, draft: BookingDraft): Promise<BookingQuote> {
  const raw = await apiJson<Raw>(`/services/${enc(serviceId)}/quote`, { method: "POST", json: draftBody(draft) });
  return {
    currency: raw.currency,
    baseAmount: raw.base_amount,
    addonsAmount: raw.addons_amount,
    totalAmount: raw.total_amount,
    dueNow: raw.due_now,
    durationMinutes: raw.duration_minutes ?? 0,
    addons: (raw.addons ?? []).map((line: Raw) => ({ title: line.title, unitPrice: line.unit_price, quantity: line.quantity })),
  };
}

export async function createBooking(accessToken: string, serviceId: string, draft: BookingDraft) {
  const json = {
    ...draftBody(draft),
    preferred_date: draft.preferredDate ?? null,
    preferred_time_window: draft.preferredTimeWindow ?? null,
    idempotency_key: draft.idempotencyKey ?? null,
  };
  return toBooking(await apiJson<Raw>(`/services/${enc(serviceId)}/bookings`, post(accessToken, json)));
}

/* Bookings */

export async function fetchMyBookings(accessToken: string) {
  return (await apiJson<Raw[]>("/bookings", { accessToken, query: { limit: 100 } })).map(toBooking);
}

/** For the customer or the provider: the API knows which is asking. */
export async function fetchBooking(accessToken: string, bookingId: string) {
  return toBooking(await apiJson<Raw>(`/bookings/${enc(bookingId)}`, { accessToken }));
}

export async function startBookingCheckout(accessToken: string, bookingId: string, callbackUrl: string) {
  const raw = await apiJson<Raw>(`/bookings/${enc(bookingId)}/checkout`, { method: "POST", accessToken, query: { callback_url: callbackUrl } });
  return { url: (raw.authorization_url as string | null) ?? null, reference: (raw.reference as string | null) ?? null };
}

export async function fetchBookingHold(accessToken: string, bookingId: string): Promise<BookingHold> {
  const raw = await apiJson<Raw>(`/bookings/${enc(bookingId)}/hold`, { accessToken });
  return {
    amountHeld: raw.amount_held ?? 0,
    workCompletedAt: raw.work_completed_at ?? null,
    autoReleaseAt: raw.auto_release_at ?? null,
    customerConfirmedAt: raw.customer_confirmed_at ?? null,
    releasedAt: raw.released_at ?? null,
    releaseReason: raw.release_reason ?? null,
    awaitingConfirmation: Boolean(raw.awaiting_confirmation),
  };
}

export async function confirmBookingWork(accessToken: string, bookingId: string) {
  return toBooking(await apiJson<Raw>(`/bookings/${enc(bookingId)}/confirm`, post(accessToken)));
}

export async function transitionBooking(accessToken: string, bookingId: string, toStatus: string, note?: string | null) {
  return toBooking(await apiJson<Raw>(`/bookings/${enc(bookingId)}/transition`, post(accessToken, { to_status: toStatus, note: note?.trim() || null })));
}

export async function reviewBooking(accessToken: string, bookingId: string, rating: number, comment: string) {
  await apiFetch(`/bookings/${enc(bookingId)}/review`, post(accessToken, { rating, comment: comment.trim() || null }));
}

/* Disputes */

export async function fetchDispute(accessToken: string, bookingId: string) {
  return toDispute(await apiJson<Raw>(`/bookings/${enc(bookingId)}/dispute`, { accessToken }));
}

export async function raiseDispute(
  accessToken: string,
  bookingId: string,
  input: { reasonCode: string; description: string; desiredOutcome: string | null },
) {
  const json = { reason_code: input.reasonCode, description: input.description.trim(), desired_outcome: input.desiredOutcome };
  return toDispute(await apiJson<Raw>(`/bookings/${enc(bookingId)}/dispute`, post(accessToken, json)));
}

export async function answerDispute(accessToken: string, bookingId: string, statement: string) {
  return toDispute(await apiJson<Raw>(`/bookings/${enc(bookingId)}/dispute/respond`, post(accessToken, { statement: statement.trim() })));
}

export async function withdrawDispute(accessToken: string, bookingId: string) {
  return toDispute(await apiJson<Raw>(`/bookings/${enc(bookingId)}/dispute/withdraw`, post(accessToken)));
}

async function filesForm(files: PickedFile[], caption?: string) {
  const form = new FormData();
  for (const file of files) await appendPickedFile(form, "files", file);
  if (caption?.trim()) form.append("caption", caption.trim());
  return form;
}

export async function addDisputeEvidence(accessToken: string, bookingId: string, files: PickedFile[], caption?: string) {
  const body = await filesForm(files, caption);
  return (await apiJson<Raw[]>(`/bookings/${enc(bookingId)}/dispute/evidence`, { method: "POST", accessToken, body })).map(toSharedFile);
}

/* Quotes */

export async function requestQuotation(
  accessToken: string,
  serviceId: string,
  input: {
    brief: string;
    preferredDate: string | null;
    locationMode: string | null;
    locationCity: string | null;
    budgetAmount: number | null;
    packageId: string | null;
  },
  key: string,
) {
  const json = {
    brief: input.brief.trim(),
    preferred_date: input.preferredDate,
    location_mode: input.locationMode,
    location_city: input.locationCity,
    budget_amount: input.budgetAmount,
    package_id: input.packageId,
  };
  return toQuotation(await apiJson<Raw>(`/services/${enc(serviceId)}/quotations`, { ...post(accessToken, json), headers: { "Idempotency-Key": key } }));
}

export async function fetchMyQuotations(accessToken: string) {
  return (await apiJson<Raw[]>("/quotations", { accessToken })).map(toQuotation);
}

export async function offerOnQuotation(
  accessToken: string,
  quotationId: string,
  input: { amount: number; message: string; durationMinutes: number | null },
) {
  const json = { amount: input.amount, message: input.message.trim() || null, estimated_duration_minutes: input.durationMinutes };
  return toQuotation(await apiJson<Raw>(`/quotations/${enc(quotationId)}/offers`, post(accessToken, json)));
}

/** Makes the booking, which is what comes back. */
export async function acceptQuotation(
  accessToken: string,
  quotationId: string,
  input: { startAt: string; locationAddress?: string; customerNote?: string; amount?: number | null },
) {
  const json = {
    start_at: input.startAt,
    location_address: input.locationAddress?.trim() || null,
    customer_note: input.customerNote?.trim() || null,
    amount: input.amount ?? null,
  };
  return toBooking(await apiJson<Raw>(`/quotations/${enc(quotationId)}/accept`, post(accessToken, json)));
}

export async function declineQuotation(accessToken: string, quotationId: string) {
  return toQuotation(await apiJson<Raw>(`/quotations/${enc(quotationId)}/decline`, post(accessToken)));
}

export async function addQuotationFiles(accessToken: string, quotationId: string, files: PickedFile[], caption?: string) {
  const body = await filesForm(files, caption);
  return (await apiJson<Raw[]>(`/quotations/${enc(quotationId)}/attachments`, { method: "POST", accessToken, body })).map(toSharedFile);
}

export async function removeQuotationFile(accessToken: string, quotationId: string, fileId: string) {
  await apiFetch(`/quotations/${enc(quotationId)}/attachments/${enc(fileId)}`, { method: "DELETE", accessToken });
}
