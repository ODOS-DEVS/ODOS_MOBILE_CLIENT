import type {
  Booking,
  BookingDispute,
  ProviderProject,
  Quotation,
  ServiceAddon,
  ServiceCategory,
  ServiceDetail,
  ServiceImage,
  ServicePackage,
  ServiceSummary,
  SharedFile,
  TeamMember,
} from "@/types/service";
import { resolveApiMediaUrl } from "@/utils/media";
import { toBookingStatus } from "@/utils/serviceBookings";

/** The services API's names, turned into the app's. Screens never see a raw answer. */

export type Raw = Record<string, any>;

/** Files kept on the API's own server come as a path. */
const media = (value?: string | null) => resolveApiMediaUrl(value) ?? null;
const list = (value: unknown): Raw[] => (Array.isArray(value) ? value : []);

export const toCategory = (raw: Raw): ServiceCategory => ({
  id: raw.id,
  slug: raw.slug,
  title: raw.title,
  subtitle: raw.subtitle ?? null,
  icon: raw.icon ?? null,
  imageUrl: media(raw.image_url),
  parentId: raw.parent_id ?? null,
  sortOrder: raw.sort_order ?? 0,
});

export const toSummary = (raw: Raw): ServiceSummary => ({
  id: raw.id,
  slug: raw.slug,
  title: raw.title,
  summary: raw.summary ?? null,
  storeId: raw.store_id,
  categoryId: raw.category_id ?? null,
  pricingModel: raw.pricing_model,
  bookingType: raw.booking_type,
  basePrice: Number(raw.base_price ?? 0),
  fromPrice: raw.from_price ?? null,
  currency: raw.currency ?? "GHS",
  durationMinutes: raw.duration_minutes ?? null,
  locationModes: raw.location_modes ?? [],
  rating: raw.rating ?? null,
  reviewCount: raw.review_count ?? 0,
  bookingCount: raw.booking_count ?? 0,
  providerName: raw.provider_name ?? null,
  providerVerification: raw.provider_verification ?? null,
  providerCity: raw.provider_city ?? null,
  imageUrl: media(raw.image_url),
  status: raw.status ?? "active",
});

export const toPackage = (raw: Raw): ServicePackage => ({
  id: raw.id,
  name: raw.title,
  description: raw.description ?? null,
  price: Number(raw.price ?? 0),
  durationMinutes: raw.duration_minutes ?? null,
  inclusions: raw.inclusions ?? [],
  minQuantity: raw.min_quantity ?? 1,
  isActive: raw.is_active ?? true,
  sortOrder: raw.sort_order ?? 0,
});

export const toAddon = (raw: Raw): ServiceAddon => ({
  id: raw.id,
  name: raw.title,
  description: raw.description ?? null,
  price: Number(raw.price ?? 0),
  maxQuantity: raw.max_quantity ?? 1,
  durationMinutes: raw.duration_minutes ?? 0,
  isActive: raw.is_active ?? true,
  sortOrder: raw.sort_order ?? 0,
});

export const toServiceImage = (raw: Raw): ServiceImage => ({
  id: raw.id,
  imageUrl: media(raw.image_url),
  caption: raw.caption ?? null,
  sortOrder: raw.sort_order ?? 0,
});

export const toProject = (raw: Raw): ProviderProject => ({
  id: raw.id,
  serviceId: raw.service_id ?? null,
  title: raw.title,
  summary: raw.summary ?? null,
  description: raw.description ?? null,
  location: raw.location ?? null,
  completedOn: raw.completed_on ?? null,
  durationLabel: raw.duration_label ?? null,
  tags: raw.tags ?? [],
  isPublished: raw.is_published ?? true,
  sortOrder: raw.sort_order ?? 0,
  coverUrl: media(raw.cover_url),
  images: list(raw.images).map((image) => ({
    id: image.id,
    url: media(image.image_url) ?? "",
    caption: image.caption ?? null,
    kind: image.kind === "before" || image.kind === "after" ? image.kind : "gallery",
    sortOrder: image.sort_order ?? 0,
  })),
});

const toProvider = (raw: Raw): ServiceDetail["provider"] => ({
  storeId: raw.store_id,
  slug: raw.slug,
  name: raw.name,
  city: raw.city ?? null,
  verification: raw.verification,
  headline: raw.headline ?? null,
  yearsExperience: raw.years_experience ?? null,
  rating: raw.rating ?? null,
  logoUrl: media(raw.logo_url),
  coverUrl: media(raw.cover_url),
  bio: raw.bio ?? null,
  credentials: raw.credentials ?? [],
  serviceAreas: raw.service_areas ?? [],
  memberSince: raw.member_since ?? null,
  completedJobs: raw.completed_jobs ?? null,
  reviewCount: raw.review_count ?? null,
});

export const toDetail = (raw: Raw): ServiceDetail => {
  const photos = list(raw.images).filter((image) => image.image_url);
  return {
    ...toSummary(raw),
    provider: raw.provider ? toProvider(raw.provider) : null,
    projects: list(raw.projects).map(toProject),
    description: raw.description ?? null,
    paymentTiming: raw.payment_timing === "free" ? "free" : "upfront",
    serviceAreas: raw.service_areas ?? [],
    leadTimeHours: raw.lead_time_hours ?? 2,
    maxAdvanceDays: raw.max_advance_days ?? 60,
    requirementsNote: raw.requirements_note ?? null,
    cancellationPolicy: raw.cancellation_policy ?? null,
    cancellationFreeHours: raw.cancellation_free_hours ?? null,
    cancellationFeePercent: raw.cancellation_fee_percent ?? null,
    packages: list(raw.packages).map(toPackage),
    addons: list(raw.addons).map(toAddon),
    images: photos.map((image) => media(image.image_url) as string),
    portfolio: photos
      .filter((image) => image.is_portfolio)
      .map((image) => ({ url: media(image.image_url) as string, caption: image.caption ?? null })),
  };
};

export const toTeamMember = (raw: Raw): TeamMember => ({
  id: raw.id,
  fullName: raw.full_name,
  roleTitle: raw.role_title ?? null,
  phoneNumber: raw.phone_number ?? null,
  email: raw.email ?? null,
  avatarUrl: media(raw.avatar_url),
  specialties: raw.specialties ?? [],
  isPublic: Boolean(raw.is_public),
  isActive: raw.is_active !== false,
  sortOrder: raw.sort_order ?? 0,
});

export const toBooking = (raw: Raw): Booking => ({
  id: raw.id,
  bookingNumber: raw.booking_number,
  hasReview: Boolean(raw.has_review),
  awaitingConfirmation: Boolean(raw.awaiting_confirmation),
  serviceId: raw.service_id,
  storeId: raw.store_id,
  status: toBookingStatus(raw.status),
  bookingType: raw.booking_type,
  scheduledStartAt: raw.scheduled_start_at ?? null,
  scheduledEndAt: raw.scheduled_end_at ?? null,
  locationMode: raw.location_mode ?? null,
  locationAddress: raw.location_address ?? null,
  locationCity: raw.location_city ?? null,
  customerNote: raw.customer_note ?? null,
  currency: raw.currency ?? "GHS",
  baseAmount: Number(raw.base_amount ?? 0),
  addonsAmount: Number(raw.addons_amount ?? 0),
  totalAmount: Number(raw.total_amount ?? 0),
  amountPaid: Number(raw.amount_paid ?? 0),
  paymentStatus: raw.payment_status ?? "",
  cancellationTerms: { freeHours: raw.cancellation_free_hours ?? null, feePercent: raw.cancellation_fee_percent ?? null },
  paymentDeadlineAt: raw.payment_deadline_at ?? null,
  createdAt: raw.created_at,
  preferredDate: raw.preferred_date ?? null,
  preferredTimeWindow: raw.preferred_time_window ?? null,
  packageId: raw.package_id ?? null,
  packageTitle: raw.package_title ?? null,
  serviceTitle: raw.service_title ?? null,
  providerName: raw.provider_name ?? null,
  paymentTiming: raw.payment_timing === "free" ? "free" : "upfront",
  customerName: raw.customer_name ?? null,
  quotationReference: raw.quotation_reference ?? null,
  isSelfBooking: Boolean(raw.is_self_booking),
  assignedMember: raw.assigned_member ? toTeamMember(raw.assigned_member) : null,
  addons: list(raw.addons).map((line) => ({ title: line.title, quantity: line.quantity, lineTotal: Number(line.line_total ?? 0) })),
  providerNetAmount: raw.provider_net_amount ?? null,
  history: list(raw.status_history).map((event) => ({
    toStatus: toBookingStatus(event.to_status),
    actorRole: event.actor_role,
    note: event.note ?? null,
    createdAt: event.created_at,
  })),
});

export const toSharedFile = (raw: Raw): SharedFile => ({
  id: raw.id,
  actorRole: raw.actor_role,
  fileUrl: media(raw.file_url) ?? "",
  fileKind: raw.file_kind === "image" ? "image" : "file",
  fileName: raw.file_name ?? null,
  caption: raw.caption ?? null,
  createdAt: raw.created_at,
});

export const toQuotation = (raw: Raw): Quotation => ({
  id: raw.id,
  reference: raw.reference,
  serviceId: raw.service_id,
  storeId: raw.store_id,
  status: raw.status,
  customerBrief: raw.customer_brief,
  preferredDate: raw.preferred_date ?? null,
  locationMode: raw.location_mode ?? null,
  locationCity: raw.location_city ?? null,
  quotedAmount: raw.quoted_amount ?? null,
  serviceTitle: raw.service_title ?? null,
  budgetAmount: raw.budget_amount ?? null,
  packageId: raw.package_id ?? null,
  packageTitle: raw.package_title ?? null,
  customerName: raw.customer_name ?? null,
  currency: raw.currency ?? "GHS",
  providerMessage: raw.provider_message ?? null,
  estimatedDurationMinutes: raw.estimated_duration_minutes ?? null,
  expiresAt: raw.expires_at ?? null,
  bookingId: raw.booking_id ?? null,
  createdAt: raw.created_at,
  offers: list(raw.offers).map((offer) => ({
    id: offer.id,
    actorRole: offer.actor_role,
    amount: Number(offer.amount),
    currency: offer.currency,
    message: offer.message ?? null,
    estimatedDurationMinutes: offer.estimated_duration_minutes ?? null,
    status: offer.status,
    createdAt: offer.created_at,
  })),
  attachments: list(raw.attachments).map(toSharedFile),
  canAccept: raw.can_accept ?? false,
});

export const toDispute = (raw: Raw): BookingDispute => ({
  id: raw.id,
  reference: raw.reference,
  bookingId: raw.booking_id,
  raisedByRole: raw.raised_by_role,
  reasonCode: raw.reason_code,
  description: raw.description,
  desiredOutcome: raw.desired_outcome ?? null,
  respondentStatement: raw.respondent_statement ?? null,
  respondentRespondedAt: raw.respondent_responded_at ?? null,
  status: raw.status,
  resolution: raw.resolution ?? null,
  resolutionNote: raw.resolution_note ?? null,
  resolvedAt: raw.resolved_at ?? null,
  createdAt: raw.created_at,
  evidence: list(raw.evidence).map(toSharedFile),
});
