import type { BadgeTone } from "@/components/ui/Badge";
import { formatMoney } from "@/components/ui/formatMoney";
import type { OwnServiceStatus, ServiceBookingType, ServicePaymentTiming, ServicePricingModel, ServiceSummary } from "@/types/service";

/** A provider's own listings: the words of the form, where a listing stands, and what it may do next. */

export const PRICING_MODELS: { value: ServicePricingModel; label: string; description: string }[] = [
  { value: "package", label: "A price for each package", description: "You list what you offer and what each includes" },
  { value: "fixed", label: "One fixed price", description: "The same price every time" },
  { value: "starting_at", label: "From a starting price", description: "Shown as “From GH₵200”" },
  { value: "consultation", label: "I’ll quote after I see the job", description: "Free first visit, price agreed after" },
  { value: "quote", label: "Price on request", description: "No price shown until you quote" },
  { value: "hourly", label: "By the hour", description: "For tutoring and consulting" },
];

/** Ways of charging with no figure to type. */
export const hasNoPrice = (model: ServicePricingModel) => model === "quote" || model === "consultation" || model === "package";

export const BOOKING_TYPES: { value: ServiceBookingType; label: string; description: string }[] = [
  { value: "request", label: "Customer requests, I accept", description: "You look at each request before it’s booked" },
  { value: "instant", label: "Customers book a time instantly", description: "From the hours you set. Nothing to accept" },
];

export const PAYMENT_TIMINGS: { value: ServicePaymentTiming; label: string; description: string }[] = [
  { value: "upfront", label: "Customer pays upfront", description: "ODOS holds it until the work is confirmed" },
  { value: "free", label: "No charge at booking", description: "For a consultation, or a quote first" },
];

const LABELS: Record<string, { label: string; tone: BadgeTone }> = {
  draft: { label: "Draft", tone: "neutral" },
  pending_review: { label: "In review", tone: "warning" },
  active: { label: "Live", tone: "success" },
  paused: { label: "Paused", tone: "neutral" },
  archived: { label: "Archived", tone: "neutral" },
  rejected: { label: "Needs changes", tone: "danger" },
};
export const listingStatus = (status: string) => LABELS[status] ?? { label: "Draft", tone: "neutral" as BadgeTone };

export type ListingStep = { label: string; to: OwnServiceStatus; done: string; needsApproval: boolean };

/** The one move open to a listing. Only ODOS can make a new one live. */
export function listingStep(status: string): ListingStep {
  if (status === "active") return { label: "Pause this service", to: "paused", done: "Paused. Shoppers can’t see it now.", needsApproval: false };
  if (status === "pending_review") return { label: "Withdraw from review", to: "draft", done: "Withdrawn. It’s a draft again.", needsApproval: false };
  if (status === "paused") return { label: "Put back live", to: "pending_review", done: "Back where shoppers can see it.", needsApproval: true };
  return { label: "Submit for review", to: "pending_review", done: "Sent for review. ODOS publishes it once it’s approved.", needsApproval: true };
}

export function ownPrice(service: Pick<ServiceSummary, "pricingModel" | "basePrice" | "fromPrice">): string {
  if (service.pricingModel === "quote" || service.pricingModel === "consultation") return "Quoted per job";
  const price = service.fromPrice ?? service.basePrice;
  if (service.pricingModel === "package") return price ? `From ${formatMoney(price)}` : "No packages yet";
  if (price === null) return "No price yet";
  if (service.pricingModel === "hourly") return `${formatMoney(price)} an hour`;
  return service.pricingModel === "starting_at" ? `From ${formatMoney(price)}` : formatMoney(price);
}

/** One for each form, so pressing Create again after a dropped connection can't list it twice. */
export const newCreateKey = () => `app-service-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
