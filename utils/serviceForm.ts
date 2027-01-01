import type { ServiceDetail, ServiceInput, ServiceLocationMode } from "@/types/service";
import { parseCedis } from "./priceInput";
import { editTriggersReview } from "./serviceReview";

/** A listing as its form holds it: text as it was typed, read only when it is saved. */
export type ServiceDraft = {
  title: string;
  summary: string;
  description: string;
  requirementsNote: string;
  categoryId: string;
  pricingModel: ServiceInput["pricingModel"];
  price: string;
  /** Minutes, or "" for "depends on the job". */
  duration: string;
  bookingType: ServiceInput["bookingType"];
  paymentTiming: ServiceInput["paymentTiming"];
  locationModes: ServiceLocationMode[];
  serviceAreas: string[];
  leadTime: string;
  advance: string;
  freeHours: string;
  feePercent: string;
  cancellationPolicy: string;
};

const text = (value: number | null | undefined) => (value === null || value === undefined ? "" : String(value));

export function serviceDraft(service?: ServiceDetail): ServiceDraft {
  return {
    title: service?.title ?? "",
    summary: service?.summary ?? "",
    description: service?.description ?? "",
    requirementsNote: service?.requirementsNote ?? "",
    categoryId: service?.categoryId ?? "",
    pricingModel: service?.pricingModel ?? "package",
    price: service?.basePrice ? String(service.basePrice) : "",
    duration: text(service?.durationMinutes),
    bookingType: service?.bookingType ?? "request",
    paymentTiming: service?.paymentTiming ?? "upfront",
    locationModes: service?.locationModes ?? [],
    serviceAreas: service?.serviceAreas ?? [],
    leadTime: text(service?.leadTimeHours ?? 2),
    advance: text(service?.maxAdvanceDays ?? 60),
    freeHours: text(service?.cancellationFreeHours),
    feePercent: text(service?.cancellationFeePercent),
    cancellationPolicy: service?.cancellationPolicy ?? "",
  };
}

/** Going back to a set price also goes back to booking, not asking. */
export const withPricing = (draft: ServiceDraft, pricingModel: ServiceDraft["pricingModel"]): Partial<ServiceDraft> => ({
  pricingModel,
  ...(!isQuotedModel(pricingModel) && isQuotedModel(draft.pricingModel) ? { bookingType: "request" as const } : null),
});

const isQuotedModel = (model: ServiceDraft["pricingModel"]) => model === "quote" || model === "consultation";

export type ServiceProblems = Partial<Record<"title" | "categoryId" | "price" | "leadTime" | "advance" | "cancel", string>>;

export function serviceProblems(draft: ServiceDraft): ServiceProblems {
  const problems: ServiceProblems = {};
  if (draft.title.trim().length < 3) problems.title = "Give the service a name of at least 3 characters.";
  if (!draft.categoryId) problems.categoryId = "Choose your trade. Customers search by it.";
  if (!isQuotedModel(draft.pricingModel) && draft.pricingModel !== "package") {
    const { amount, problem } = parseCedis(draft.price);
    if (problem) problems.price = problem;
    else if (!amount) problems.price = "Set a price, or choose a different way of charging.";
  }
  if (Number(draft.leadTime || 0) > 720) problems.leadTime = "At most 720 hours.";
  const advance = Number(draft.advance);
  if (!(advance >= 1 && advance <= 365)) problems.advance = "Between 1 and 365 days.";
  if (Boolean(draft.freeHours) !== Boolean(draft.feePercent)) problems.cancel = "Fill in both cancellation boxes, or leave both empty for a full refund.";
  else if (draft.freeHours && !(Number(draft.freeHours) >= 1 && Number(draft.freeHours) <= 720)) problems.cancel = "The free cancellation window is 1 to 720 hours.";
  else if (Number(draft.feePercent) > 100) problems.cancel = "The cancellation fee is 0 to 100%.";
  return problems;
}

const orNull = (value: string) => value.trim() || null;

export function serviceInput(draft: ServiceDraft): ServiceInput {
  const quoted = isQuotedModel(draft.pricingModel);
  return {
    title: draft.title.trim(),
    summary: orNull(draft.summary),
    description: orNull(draft.description),
    requirementsNote: orNull(draft.requirementsNote),
    categoryId: draft.categoryId || null,
    pricingModel: draft.pricingModel,
    // Work priced per job can't be booked outright, so a shopper has to be shown the way to ask.
    bookingType: quoted ? (draft.pricingModel as "quote" | "consultation") : draft.bookingType,
    paymentTiming: quoted ? "upfront" : draft.paymentTiming,
    basePrice: quoted || draft.pricingModel === "package" ? 0 : (parseCedis(draft.price).amount ?? 0),
    durationMinutes: draft.duration ? Number(draft.duration) : null,
    leadTimeHours: Number(draft.leadTime || 0),
    maxAdvanceDays: Number(draft.advance),
    locationModes: draft.locationModes,
    serviceAreas: draft.serviceAreas,
    cancellationPolicy: orNull(draft.cancellationPolicy),
    cancellationFreeHours: draft.freeHours ? Number(draft.freeHours) : null,
    cancellationFeePercent: draft.feePercent ? Number(draft.feePercent) : null,
  };
}

const reviewed = (draft: ServiceDraft) => ({ ...draft, serviceAreas: draft.serviceAreas.join("\n") });

export const listingEditTriggersReview = (status: string, before: ServiceDraft, after: ServiceDraft) => editTriggersReview(status, reviewed(before), reviewed(after));
