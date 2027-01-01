import { apiFetch, apiJson } from "@/services/apiClient";
import { toAddon, toBooking, toDetail, toPackage, toProject, toQuotation, toServiceImage, toSummary, toTeamMember, type Raw } from "@/services/serviceWire";
import type {
  AvailabilityException,
  AvailabilityRule,
  OwnServiceStatus,
  ProjectPhotoKind,
  ProviderApplicationInput,
  ProviderProjectInput,
  ProviderState,
  ServiceAddonInput,
  ServiceInput,
  ServicePackageInput,
  TeamMemberInput,
} from "@/types/service";
import { appendPickedFile, type PickedFile } from "@/utils/sellerFiles";

export type SavedDayOff = { id: string; day: string; note: string | null; everyService: boolean };

/** A provider's own listings, week, bookings, past work and team. */

const BASE = "/vendor/services";
const PROJECTS = "/vendor/projects";
const enc = encodeURIComponent;
const one = (serviceId: string) => `${BASE}/${enc(serviceId)}`;
const send = (accessToken: string, method: string, json?: unknown) => ({ method, accessToken, ...(json === undefined ? null : { json }) });
/** A repeat with the same key answers with the first record, never a second. */
const create = (accessToken: string, json: unknown, key: string) => ({ ...send(accessToken, "POST", json), headers: { "Idempotency-Key": key } });

async function photosForm(files: PickedFile[]) {
  const form = new FormData();
  for (const file of files) await appendPickedFile(form, "images", file);
  return form;
}

/* Standing */

const toState = (raw: Raw): ProviderState => ({
  hasStore: raw.has_store,
  servicesEnabled: raw.services_enabled,
  verification: raw.verification,
  applied: raw.applied ?? false,
  // Missing on an older API, where the safe reading is "not yet".
  canSubmitListings: raw.can_submit_listings ?? false,
  profileOnly: raw.profile_only ?? false,
  rejectionReason: raw.rejection_reason ?? null,
  changesRequested: raw.changes_requested ?? null,
  headline: raw.headline ?? null,
  bio: raw.bio ?? null,
  yearsExperience: raw.years_experience ?? null,
  categoryIds: raw.category_ids ?? [],
  serviceAreas: raw.service_areas ?? [],
  locationModes: raw.location_modes ?? [],
  credentials: raw.credentials ?? [],
  portfolioUrls: raw.portfolio_urls ?? [],
});

export async function getProviderState(accessToken: string) {
  return toState(await apiJson<Raw>(`${BASE}/eligibility`, { accessToken }));
}

export async function switchServicesOn(accessToken: string) {
  return toState(await apiJson<Raw>(`${BASE}/enable`, send(accessToken, "POST")));
}

export async function applyAsProvider(accessToken: string, input: ProviderApplicationInput) {
  const json = {
    headline: input.headline.trim(),
    bio: input.bio?.trim() || null,
    years_experience: input.yearsExperience,
    category_ids: input.categoryIds,
    service_areas: input.serviceAreas,
    location_modes: input.locationModes,
    credentials: input.credentials,
    portfolio_urls: input.portfolioUrls,
  };
  return toState(await apiJson<Raw>(`${BASE}/apply`, send(accessToken, "POST", json)));
}

/* Listings */

const serviceBody = (input: Partial<ServiceInput>) => ({
  title: input.title,
  summary: input.summary,
  description: input.description,
  category_id: input.categoryId,
  pricing_model: input.pricingModel,
  booking_type: input.bookingType,
  payment_timing: input.paymentTiming,
  base_price: input.basePrice,
  duration_minutes: input.durationMinutes,
  lead_time_hours: input.leadTimeHours,
  max_advance_days: input.maxAdvanceDays,
  location_modes: input.locationModes,
  service_areas: input.serviceAreas,
  requirements_note: input.requirementsNote,
  cancellation_policy: input.cancellationPolicy,
  cancellation_free_hours: input.cancellationFreeHours,
  cancellation_fee_percent: input.cancellationFeePercent,
});

export async function listMyServices(accessToken: string) {
  return (await apiJson<Raw[]>(BASE, { accessToken })).map(toSummary);
}

/** Whatever its status, unlike the page shoppers read. */
export async function getMyService(accessToken: string, serviceId: string) {
  const raw = await apiJson<Raw>(one(serviceId), { accessToken });
  return { ...toDetail(raw), rejectionReason: (raw.rejection_reason ?? null) as string | null };
}

export async function createService(accessToken: string, input: ServiceInput, key: string) {
  return toDetail(await apiJson<Raw>(BASE, create(accessToken, serviceBody(input), key)));
}

export async function updateService(accessToken: string, serviceId: string, input: Partial<ServiceInput>) {
  return toDetail(await apiJson<Raw>(one(serviceId), send(accessToken, "PATCH", serviceBody(input))));
}

export async function setServiceStatus(accessToken: string, serviceId: string, status: OwnServiceStatus) {
  await apiFetch(`${one(serviceId)}/status`, { method: "POST", accessToken, query: { status } });
}

/* Photos */

export async function listServicePhotos(accessToken: string, serviceId: string) {
  return (await apiJson<Raw[]>(`${one(serviceId)}/images`, { accessToken })).map(toServiceImage);
}

export async function addServicePhotos(accessToken: string, serviceId: string, files: PickedFile[]) {
  await apiFetch(`${one(serviceId)}/images`, { method: "POST", accessToken, body: await photosForm(files) });
}

export async function removeServicePhoto(accessToken: string, serviceId: string, imageId: string) {
  await apiFetch(`${one(serviceId)}/images/${enc(imageId)}`, send(accessToken, "DELETE"));
}

/* Packages and extras */

const packageBody = (input: ServicePackageInput) => ({
  title: input.name,
  description: input.description,
  price: input.price,
  duration_minutes: input.durationMinutes,
  inclusions: input.inclusions,
  min_quantity: input.minQuantity,
  is_active: input.isActive,
  sort_order: input.sortOrder,
});

const addonBody = (input: ServiceAddonInput) => ({
  title: input.name,
  description: input.description,
  price: input.price,
  duration_minutes: input.durationMinutes,
  max_quantity: input.maxQuantity,
  is_active: input.isActive,
  sort_order: input.sortOrder,
});

export async function listMenu(accessToken: string, serviceId: string) {
  const [packages, addons] = await Promise.all([
    apiJson<Raw[]>(`${one(serviceId)}/packages`, { accessToken }),
    apiJson<Raw[]>(`${one(serviceId)}/addons`, { accessToken }),
  ]);
  return { packages: packages.map(toPackage), addons: addons.map(toAddon) };
}

const saveLine = (kind: "packages" | "addons") => (accessToken: string, serviceId: string, id: string | null, json: unknown, key: string) =>
  apiFetch(`${one(serviceId)}/${kind}${id ? `/${enc(id)}` : ""}`, id ? send(accessToken, "PUT", json) : create(accessToken, json, key));

export const savePackage = (accessToken: string, serviceId: string, id: string | null, input: ServicePackageInput, key: string) =>
  saveLine("packages")(accessToken, serviceId, id, packageBody(input), key);
export const saveAddon = (accessToken: string, serviceId: string, id: string | null, input: ServiceAddonInput, key: string) =>
  saveLine("addons")(accessToken, serviceId, id, addonBody(input), key);

export async function removeMenuLine(accessToken: string, serviceId: string, kind: "packages" | "addons", id: string) {
  await apiFetch(`${one(serviceId)}/${kind}/${enc(id)}`, send(accessToken, "DELETE"));
}

/* Working week */

export async function getWeek(accessToken: string, serviceId: string): Promise<AvailabilityRule[]> {
  const rows = await apiJson<Raw[]>(`${one(serviceId)}/availability`, { accessToken });
  return rows
    .filter((row) => row.is_active !== false)
    .map((row) => ({ weekday: row.weekday, startTime: String(row.start_time).slice(0, 5), endTime: String(row.end_time).slice(0, 5) }));
}

/** Replaces the whole week, so it always sends every open stretch. */
export async function saveWeek(accessToken: string, serviceId: string, rules: AvailabilityRule[]) {
  const json = rules.map((rule) => ({ weekday: rule.weekday, start_time: rule.startTime, end_time: rule.endTime }));
  await apiFetch(`${one(serviceId)}/availability`, send(accessToken, "PUT", json));
}

export async function addDayOff(accessToken: string, serviceId: string, day: AvailabilityException) {
  const json = {
    service_id: serviceId,
    exception_date: day.exceptionDate,
    is_available: day.isAvailable,
    start_time: day.startTime,
    end_time: day.endTime,
    note: day.note,
  };
  await apiFetch(`${BASE}/availability/exceptions`, send(accessToken, "POST", json));
}

/** From today on, soonest first. */
export async function listDaysOff(accessToken: string, serviceId: string): Promise<SavedDayOff[]> {
  const rows = await apiJson<Raw[]>(`${one(serviceId)}/availability/exceptions`, { accessToken });
  return rows
    .filter((row) => row.is_available === false)
    .map((row) => ({ id: String(row.id), day: String(row.exception_date), note: row.note ? String(row.note) : null, everyService: row.service_id == null }));
}

export async function removeDayOff(accessToken: string, id: string) {
  await apiFetch(`${BASE}/availability/exceptions/${enc(id)}`, { method: "DELETE", accessToken });
}

/** One person does every service, so a booking takes the time for all of them. A team's are booked side by side. */
export async function worksAlone(accessToken: string): Promise<boolean> {
  return (await apiJson<{ works_alone: boolean }>(`${BASE}/working-style`, { accessToken })).works_alone;
}

export async function setWorksAlone(accessToken: string, alone: boolean) {
  await apiFetch(`${BASE}/working-style`, send(accessToken, "PUT", { works_alone: alone }));
}

/* Bookings and quote requests */

export async function listProviderBookings(accessToken: string) {
  return (await apiJson<Raw[]>(`${BASE}/bookings/all`, { accessToken, query: { limit: 200 } })).map(toBooking);
}

export async function assignBooking(accessToken: string, bookingId: string, memberId: string | null) {
  return toBooking(
    await apiJson<Raw>(`${BASE}/bookings/${enc(bookingId)}/assignee`, { method: "POST", accessToken, query: { member_id: memberId } }),
  );
}

export async function listProviderQuotations(accessToken: string) {
  return (await apiJson<Raw[]>(`${BASE}/quotations/all`, { accessToken })).map(toQuotation);
}

/** The first price, which also starts the clock on how long it holds. Later ones are offers. */
export async function sendQuote(accessToken: string, quotationId: string, input: { amount: number; message: string; durationMinutes: number | null }) {
  const json = { amount: input.amount, message: input.message.trim() || null, estimated_duration_minutes: input.durationMinutes };
  return toQuotation(await apiJson<Raw>(`${BASE}/quotations/${enc(quotationId)}/send`, send(accessToken, "POST", json)));
}

/* Team */

const teamBody = (input: TeamMemberInput) => ({
  full_name: input.fullName.trim(),
  role_title: input.roleTitle,
  phone_number: input.phoneNumber,
  email: input.email,
  avatar_url: input.avatarUrl,
  specialties: input.specialties,
  is_public: input.isPublic,
  is_active: input.isActive,
  sort_order: input.sortOrder,
});

export async function listTeam(accessToken: string) {
  return (await apiJson<Raw[]>(`${BASE}/team/members`, { accessToken })).map(toTeamMember);
}

export async function saveTeamMember(accessToken: string, id: string | null, input: TeamMemberInput, key: string) {
  const path = `${BASE}/team/members${id ? `/${enc(id)}` : ""}`;
  return toTeamMember(await apiJson<Raw>(path, id ? send(accessToken, "PATCH", teamBody(input)) : create(accessToken, teamBody(input), key)));
}

export async function removeTeamMember(accessToken: string, id: string) {
  await apiFetch(`${BASE}/team/members/${enc(id)}`, send(accessToken, "DELETE"));
}

/* Past work */

const projectBody = (input: ProviderProjectInput) => ({
  title: input.title.trim(),
  summary: input.summary,
  description: input.description,
  location: input.location,
  completed_on: input.completedOn,
  duration_label: input.durationLabel,
  tags: input.tags,
  service_id: input.serviceId,
  is_published: input.isPublished,
  sort_order: input.sortOrder,
});

export async function listProjects(accessToken: string) {
  return (await apiJson<Raw[]>(PROJECTS, { accessToken })).map(toProject);
}

export async function saveProject(accessToken: string, id: string | null, input: ProviderProjectInput, key: string) {
  return toProject(await apiJson<Raw>(`${PROJECTS}${id ? `/${enc(id)}` : ""}`, id ? send(accessToken, "PUT", projectBody(input)) : create(accessToken, projectBody(input), key)));
}

export async function removeProject(accessToken: string, id: string) {
  await apiFetch(`${PROJECTS}/${enc(id)}`, send(accessToken, "DELETE"));
}

/** Before and after photos pair up in the order they were added. */
export async function addProjectPhotos(accessToken: string, id: string, files: PickedFile[], kind: ProjectPhotoKind) {
  const body = await photosForm(files);
  body.append("kind", kind);
  return toProject(await apiJson<Raw>(`${PROJECTS}/${enc(id)}/images`, { method: "POST", accessToken, body }));
}

export async function removeProjectPhoto(accessToken: string, id: string, imageId: string) {
  return toProject(await apiJson<Raw>(`${PROJECTS}/${enc(id)}/images/${enc(imageId)}`, send(accessToken, "DELETE")));
}
