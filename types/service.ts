/**
 * The services marketplace, as the app holds it. The API's own names stop at
 * `services/serviceWire.ts`.
 *
 * What a booking sends deliberately carries no price, total or duration: the
 * API works every figure out from the listing and refuses amounts from a phone.
 */

export type ServicePricingModel = "fixed" | "starting_at" | "hourly" | "package" | "quote" | "consultation";

/** How a service is booked. This alone decides whether a shopper books or asks for a price. */
export type ServiceBookingType = "instant" | "request" | "quote" | "consultation";

export type ServiceLocationMode = "provider" | "customer" | "remote" | "agreed";

/** `upfront` is paid to ODOS and held until the work is confirmed. `free` charges nothing at booking. */
export type ServicePaymentTiming = "upfront" | "free";

export type ServiceStatus = "draft" | "pending_review" | "active" | "paused" | "rejected" | "archived";

export type ServiceCategory = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  icon?: string | null;
  imageUrl?: string | null;
  parentId?: string | null;
  sortOrder: number;
};

export type ServiceSummary = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  storeId: string;
  categoryId: string | null;
  pricingModel: ServicePricingModel;
  bookingType: ServiceBookingType;
  basePrice: number;
  /** The cheapest package on sale, or the base price where there are none. */
  fromPrice: number | null;
  currency: string;
  durationMinutes: number | null;
  locationModes: ServiceLocationMode[];
  rating: number | null;
  reviewCount: number;
  /** Bookings completed. */
  bookingCount: number;
  providerName: string | null;
  providerVerification: string | null;
  providerCity: string | null;
  imageUrl: string | null;
  status: ServiceStatus;
};

export type ServicePackage = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number | null;
  inclusions: string[];
  /** The smallest order it is sold in, such as fifty plates. */
  minQuantity: number;
  isActive: boolean;
  sortOrder: number;
};
export type ServicePackageInput = Omit<ServicePackage, "id">;

export type ServiceAddon = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  maxQuantity: number;
  /** Time it adds to the appointment. */
  durationMinutes: number;
  isActive: boolean;
  sortOrder: number;
};
export type ServiceAddonInput = Omit<ServiceAddon, "id">;

export type ServiceImage = { id: string; imageUrl: string | null; caption: string | null; sortOrder: number };

export type ServiceReview = {
  id: string;
  rating: number;
  comment: string | null;
  providerResponse: string | null;
  /** A first name and an initial. */
  reviewerName: string;
  createdAt: string;
};

export type ProjectPhotoKind = "gallery" | "before" | "after";

export type ProjectImage = {
  id: string;
  url: string;
  caption: string | null;
  kind: ProjectPhotoKind;
  sortOrder: number;
};

/** One finished job a provider shows: its story and its photos. */
export type ProviderProject = {
  id: string;
  /** The listing it belongs to. Null shows it on all of them. */
  serviceId: string | null;
  title: string;
  summary: string | null;
  description: string | null;
  location: string | null;
  /** YYYY-MM-DD. */
  completedOn: string | null;
  durationLabel: string | null;
  tags: string[];
  isPublished: boolean;
  sortOrder: number;
  coverUrl: string | null;
  images: ProjectImage[];
};
export type ProviderProjectInput = Omit<ProviderProject, "id" | "coverUrl" | "images">;

export type ServiceProvider = {
  storeId: string;
  slug: string;
  name: string;
  city: string | null;
  verification: string;
  headline: string | null;
  yearsExperience: number | null;
  rating: number | null;
  logoUrl: string | null;
  coverUrl: string | null;
  bio: string | null;
  credentials: string[];
  serviceAreas: string[];
  memberSince: string | null;
  completedJobs: number | null;
  reviewCount: number | null;
};

export type ServiceDetail = ServiceSummary & {
  provider: ServiceProvider | null;
  /** Published past work: this listing's first, then the provider's general projects. */
  projects: ProviderProject[];
  description: string | null;
  paymentTiming: ServicePaymentTiming;
  serviceAreas: string[];
  leadTimeHours: number;
  maxAdvanceDays: number;
  requirementsNote: string | null;
  cancellationPolicy: string | null;
  /** Free to cancel until this many hours before the start. Null means no terms. */
  cancellationFreeHours: number | null;
  /** What the provider keeps after that, in percent. */
  cancellationFeePercent: number | null;
  packages: ServicePackage[];
  addons: ServiceAddon[];
  images: string[];
  portfolio: { url: string; caption: string | null }[];
};

/** What a provider sends for a listing. A field left out is left as it is. */
export type ServiceInput = {
  title: string;
  summary: string | null;
  description: string | null;
  categoryId: string | null;
  pricingModel: ServicePricingModel;
  bookingType: ServiceBookingType;
  paymentTiming: ServicePaymentTiming;
  basePrice: number;
  durationMinutes: number | null;
  leadTimeHours: number;
  maxAdvanceDays: number;
  locationModes: ServiceLocationMode[];
  serviceAreas: string[];
  requirementsNote: string | null;
  cancellationPolicy: string | null;
  cancellationFreeHours: number | null;
  cancellationFeePercent: number | null;
};

export type ServiceSort = "relevance" | "rating" | "price_low" | "price_high" | "newest" | "popular";

export type ServiceSearch = {
  q?: string;
  categoryId?: string | null;
  storeId?: string;
  city?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  minRating?: number | null;
  locationMode?: ServiceLocationMode | null;
  bookingType?: ServiceBookingType | null;
  sort?: ServiceSort;
};

/** What a customer may see of someone on the team. */
export type PublicTeamMember = {
  id: string;
  fullName: string;
  roleTitle: string | null;
  avatarUrl: string | null;
  specialties: string[];
};

/** Someone who does the work. Not an ODOS account: most have none. */
export type TeamMember = PublicTeamMember & {
  phoneNumber: string | null;
  email: string | null;
  isPublic: boolean;
  /** Off for someone who has left, so past bookings still say who went. */
  isActive: boolean;
  sortOrder: number;
};
export type TeamMemberInput = Omit<TeamMember, "id">;

export type BookingStatus =
  | "pending_provider"
  | "pending_payment"
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "declined"
  | "expired"
  | "disputed";

export type TimeWindow = "any" | "morning" | "afternoon" | "evening";

export type BookingAddon = { title: string; quantity: number; lineTotal: number };

export type BookingEvent = { toStatus: BookingStatus; actorRole: string; note: string | null; createdAt: string };

export type Booking = {
  id: string;
  bookingNumber: string;
  hasReview: boolean;
  /** The work is done and ODOS still holds the payment, until the shopper says so or the wait runs out. */
  awaitingConfirmation: boolean;
  serviceId: string;
  storeId: string;
  status: BookingStatus;
  bookingType: string;
  scheduledStartAt: string | null;
  scheduledEndAt: string | null;
  locationMode: ServiceLocationMode | null;
  locationAddress: string | null;
  locationCity: string | null;
  customerNote: string | null;
  currency: string;
  baseAmount: number;
  addonsAmount: number;
  totalAmount: number;
  amountPaid: number;
  paymentStatus: string;
  /** The terms fixed when it was booked. A refund follows these, not the listing's current ones. */
  cancellationTerms: { freeHours: number | null; feePercent: number | null };
  paymentDeadlineAt: string | null;
  createdAt: string;
  /** What was asked for when there was no time to pick. */
  preferredDate: string | null;
  preferredTimeWindow: TimeWindow | null;
  packageId: string | null;
  packageTitle: string | null;
  serviceTitle: string | null;
  providerName: string | null;
  paymentTiming: ServicePaymentTiming;
  customerName: string | null;
  quotationReference: string | null;
  /** The customer and the provider are one person, so nothing can act on it. */
  isSelfBooking: boolean;
  assignedMember: PublicTeamMember | null;
  addons: BookingAddon[];
  /** What the provider earns. The API sends it to the provider alone. */
  providerNetAmount: number | null;
  history: BookingEvent[];
};

export type BookingSlot = { startAt: string; endAt: string };

/** What a set of choices costs. The API prices it again when the booking is made. */
export type BookingQuote = {
  currency: string;
  baseAmount: number;
  addonsAmount: number;
  totalAmount: number;
  dueNow: number;
  durationMinutes: number;
  addons: { title: string; unitPrice: number; quantity: number }[];
};

export type BookingDraft = {
  packageId?: string | null;
  addons?: { addonId: string; quantity: number }[];
  hours?: number | null;
  startAt?: string | null;
  locationMode?: ServiceLocationMode | null;
  locationAddress?: string | null;
  locationCity?: string | null;
  customerNote?: string | null;
  preferredDate?: string | null;
  preferredTimeWindow?: TimeWindow | null;
  /** One for each attempt, so a repeat answers with the first booking. */
  idempotencyKey?: string | null;
};

/** What ODOS is holding on a booking, and when it leaves. */
export type BookingHold = {
  amountHeld: number;
  workCompletedAt: string | null;
  autoReleaseAt: string | null;
  customerConfirmedAt: string | null;
  releasedAt: string | null;
  releaseReason: string | null;
  /** The provider says it is done and the money has not moved. */
  awaitingConfirmation: boolean;
};

export type QuotationStatus = "requested" | "sent" | "accepted" | "declined" | "expired" | "withdrawn";

export type Party = "customer" | "provider";

export type QuotationOffer = {
  id: string;
  actorRole: Party;
  amount: number;
  currency: string;
  message: string | null;
  estimatedDurationMinutes: number | null;
  /** pending, accepted, rejected, withdrawn or superseded. */
  status: string;
  createdAt: string;
};

export type SharedFile = {
  id: string;
  actorRole: Party | "admin";
  fileUrl: string;
  fileKind: "image" | "file";
  fileName: string | null;
  caption: string | null;
  createdAt: string;
};

export type Quotation = {
  id: string;
  reference: string;
  serviceId: string;
  storeId: string;
  status: QuotationStatus;
  customerBrief: string;
  preferredDate: string | null;
  locationMode: ServiceLocationMode | null;
  locationCity: string | null;
  quotedAmount: number | null;
  /** Null from a server that doesn’t send it yet. */
  serviceTitle: string | null;
  /** What the customer said they had to spend. Never a cap. */
  budgetAmount: number | null;
  packageId: string | null;
  packageTitle: string | null;
  customerName: string | null;
  currency: string;
  providerMessage: string | null;
  estimatedDurationMinutes: number | null;
  expiresAt: string | null;
  bookingId: string | null;
  createdAt: string;
  /** Oldest first, with the ones since replaced. */
  offers: QuotationOffer[];
  attachments: SharedFile[];
  /** Whether the reader may accept what is on the table. Nobody accepts their own price. */
  canAccept: boolean;
};

export type BookingDispute = {
  id: string;
  reference: string;
  bookingId: string;
  raisedByRole: Party;
  reasonCode: string;
  description: string;
  desiredOutcome: string | null;
  respondentStatement: string | null;
  respondentRespondedAt: string | null;
  status: "open" | "resolved" | "withdrawn";
  /** `completed` paid the provider, `cancelled` returned the money. */
  resolution: "completed" | "cancelled" | null;
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
  evidence: SharedFile[];
};

/** One open stretch on a weekday. 0 is Monday, as the API counts. */
export type AvailabilityRule = { weekday: number; startTime: string; endTime: string };

/** A closed day, or other hours on one date. */
export type AvailabilityException = {
  exceptionDate: string;
  isAvailable: boolean;
  startTime: string | null;
  endTime: string | null;
  note: string | null;
};

/** What a provider may set themselves. Going live is ODOS's to give. */
export type OwnServiceStatus = "draft" | "pending_review" | "paused" | "archived";

export type ProviderState = {
  hasStore: boolean;
  servicesEnabled: boolean;
  verification: "unverified" | "pending" | "changes_requested" | "verified";
  /** Whether an application was sent. Older shops can be pending with none. */
  applied: boolean;
  canSubmitListings: boolean;
  /** An approved shop: the profile switches services on without a second review. */
  profileOnly: boolean;
  rejectionReason: string | null;
  changesRequested: string | null;
  headline: string | null;
  bio: string | null;
  yearsExperience: number | null;
  categoryIds: string[];
  serviceAreas: string[];
  locationModes: ServiceLocationMode[];
  credentials: string[];
  portfolioUrls: string[];
};

export type ProviderApplicationInput = Pick<
  ProviderState,
  "bio" | "yearsExperience" | "categoryIds" | "serviceAreas" | "locationModes" | "credentials" | "portfolioUrls"
> & { headline: string };
