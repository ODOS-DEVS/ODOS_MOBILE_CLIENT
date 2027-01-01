import type { BusinessOffering } from "@/types/store";
import type { VendorApplication } from "@/types/vendor";
import { readDevice, writeDevice } from "@/utils/deviceStorage";
import { GHANA_CARD_DIGITS, formatGhanaCard, isCompleteGhanaCard } from "@/utils/ghanaCard";
import { normalizeGhanaPhone } from "@/utils/phone";
import { appendPickedFile, type PickedFile } from "@/utils/sellerFiles";

export type Photo = { uri: string; file?: PickedFile };

export type ApplicationDraft = {
  offerings: BusinessOffering[];
  businessName: string;
  category: string;
  description: string;
  phone: string;
  storeName: string;
  storeDescription: string;
  region: string;
  city: string;
  marketId: string;
  address: string;
  latitude: number | null;
  longitude: number | null;
  ghanaCard: string;
  registration: string;
  certificate: PickedFile | null;
  logo: Photo | null;
  banner: Photo | null;
  shopPhoto: Photo | null;
  trades: string[];
  modes: string[];
  areas: string[];
  premises: boolean | null;
  years: string;
  qualifications: string[];
  portfolio: Photo[];
};

export const WAYS_TO_SELL = [
  {
    id: "products",
    offerings: ["products"],
    icon: "store",
    label: "Sell products",
    description: "I sell physical or digital products through an ODOS shop.",
    examples: "Fashion, electronics, furniture, beauty products, groceries",
  },
  {
    id: "services",
    offerings: ["services"],
    icon: "wrench",
    label: "Offer services",
    description: "Customers find, contact and book me for work I do.",
    examples: "Electricians, plumbers, photographers, tailors, tutors, caterers",
  },
  {
    id: "both",
    offerings: ["products", "services"],
    icon: "layers",
    label: "Both",
    description: "I sell products and offer services from the same business.",
    examples: "A salon selling products and styling hair; a shop that also repairs",
  },
] as const;

export const WORK_PLACES = [
  { value: "customer", label: "I travel to the customer", hint: "Plumbing, cleaning, repairs at their place" },
  { value: "provider", label: "They come to me", hint: "A salon, a studio, a workshop" },
  { value: "remote", label: "Online", hint: "Tutoring, design, consulting" },
  { value: "agreed", label: "We agree each time", hint: "Depends on the job" },
] as const;

/** The most of each the server takes. */
export const MOST = { trades: 5, areas: 20, qualifications: 10, portfolio: 6 };
const DESCRIPTION_MIN = 20;

export const newDraft = (phone?: string | null): ApplicationDraft => ({
  offerings: ["products"],
  businessName: "",
  category: "",
  description: "",
  phone: phone ?? "",
  storeName: "",
  storeDescription: "",
  region: "Greater Accra",
  city: "",
  marketId: "",
  address: "",
  latitude: null,
  longitude: null,
  ghanaCard: "",
  registration: "",
  certificate: null,
  logo: null,
  banner: null,
  shopPhoto: null,
  trades: [],
  modes: [],
  areas: [],
  premises: null,
  years: "",
  qualifications: [],
  portfolio: [],
});

const stored = (uri: string | null): Photo | null => (uri ? { uri } : null);

/** After a refusal the answers come back, so only what was wrong needs changing. */
export const draftFrom = (application: VendorApplication): ApplicationDraft => ({
  offerings: application.offerings,
  businessName: application.businessName,
  category: application.offerings.includes("products") ? application.businessCategory : "",
  description: application.businessDescription,
  phone: application.phoneNumber,
  storeName: application.storeName,
  storeDescription: application.storeDescription,
  region: application.region,
  city: application.city,
  marketId: application.marketId ?? "",
  address: application.storeLocation,
  latitude: application.storeLatitude,
  longitude: application.storeLongitude,
  ghanaCard: application.ghanaCardNumber,
  registration: application.businessRegistrationNumber,
  certificate: null,
  logo: stored(application.logoImage),
  banner: stored(application.bannerImage),
  shopPhoto: stored(application.shopImage),
  trades: application.serviceCategoryIds,
  modes: application.serviceLocationModes,
  areas: application.serviceAreas,
  premises: application.hasPhysicalPremises,
  years: application.yearsExperience === null ? "" : String(application.yearsExperience),
  qualifications: application.qualifications,
  portfolio: application.portfolioImages.map((uri) => ({ uri })),
});

export const sells = (draft: ApplicationDraft) => draft.offerings.includes("products");
export const serves = (draft: ApplicationDraft) => draft.offerings.includes("services");
export const travels = (draft: ApplicationDraft) => draft.modes.includes("customer") || draft.modes.includes("agreed");
/** A shop always has an address. Someone offering services has one only if they said so. */
export const hasAddress = (draft: ApplicationDraft) => sells(draft) || draft.premises === true;

export type StepId = "kind" | "business" | "store" | "work" | "place" | "verify" | "look";

export const stepsFor = (draft: ApplicationDraft): { id: StepId; title: string }[] => [
  { id: "kind", title: "What will you do on ODOS?" },
  { id: "business", title: "Tell us about your business" },
  { id: "store", title: sells(draft) ? "What will shoppers see?" : "What will customers see?" },
  ...(serves(draft) ? [{ id: "work" as const, title: "About the work you do" }] : []),
  ...(hasAddress(draft) ? [{ id: "place" as const, title: sells(draft) ? "Where is your shop?" : "Where customers find you" }] : []),
  { id: "verify", title: "Show us it’s you" },
  { id: "look", title: "Give it a face" },
];

export type Missing = { step: StepId; field: string; label: string };

/** Everything the server would refuse the application for, in the order it is asked. */
export function missingFrom(draft: ApplicationDraft): Missing[] {
  const missing: Missing[] = [];
  const need = (met: boolean, step: StepId, field: string, label: string) => {
    if (!met) missing.push({ step, field, label });
  };
  const words = (text: string, least = 2) => text.trim().length >= least;
  need(words(draft.businessName), "business", "businessName", "Business name");
  if (sells(draft)) need(Boolean(draft.category), "business", "category", "Business category");
  need(words(draft.description, DESCRIPTION_MIN), "business", "description", `What your business does, in at least ${DESCRIPTION_MIN} characters`);
  need(normalizeGhanaPhone(draft.phone) !== null, "business", "phone", "A 10-digit phone number");
  need(words(draft.storeName), "store", "storeName", sells(draft) ? "Shop name" : "Trading name");
  need(words(draft.storeDescription), "store", "storeDescription", sells(draft) ? "Shop description" : "Short introduction");
  need(words(draft.region), "store", "region", "Region");
  need(words(draft.city), "store", "city", "City or town");
  if (sells(draft)) need(Boolean(draft.marketId), "store", "marketId", "Preferred market");
  if (serves(draft)) {
    need(draft.trades.length > 0, "work", "trades", "At least one service category");
    need(draft.modes.length > 0, "work", "modes", "Where the work happens");
    if (travels(draft)) need(draft.areas.length > 0, "work", "areas", "The areas you travel to");
    need(draft.premises !== null, "work", "premises", "Whether customers can visit you");
  }
  if (hasAddress(draft)) need(Boolean(draft.address.trim()), "place", "address", "Street address or landmark");
  need(isCompleteGhanaCard(draft.ghanaCard), "verify", "ghanaCard", `Ghana Card number, all ${GHANA_CARD_DIGITS} digits`);
  return missing;
}

export async function applicationForm(draft: ApplicationDraft): Promise<FormData> {
  const form = new FormData();
  const put = (name: string, value: string | number | null | undefined) => {
    const text = String(value ?? "").trim();
    if (text) form.append(name, text);
  };
  put("offerings", draft.offerings.join(","));
  put("business_name", draft.businessName);
  put("business_description", draft.description);
  put("phone_number", draft.phone);
  put("region", draft.region);
  put("city", draft.city);
  put("store_name", draft.storeName);
  put("store_description", draft.storeDescription);
  put("ghana_card_number", formatGhanaCard(draft.ghanaCard));
  put("business_registration_number", draft.registration);
  if (sells(draft)) {
    put("business_category", draft.category);
    put("market_id", draft.marketId);
  }
  if (hasAddress(draft)) {
    put("store_location", draft.address);
    put("store_latitude", draft.latitude);
    put("store_longitude", draft.longitude);
  }
  if (serves(draft)) {
    put("service_category_ids", draft.trades.join(","));
    put("service_location_modes", draft.modes.join(","));
    // Areas and qualifications are written by hand and may hold commas.
    if (travels(draft)) put("service_areas", draft.areas.join("\n"));
    put("qualifications", draft.qualifications.join("\n"));
    put("years_experience", draft.years);
    if (draft.premises !== null) form.append("has_physical_premises", String(draft.premises));
    for (const photo of draft.portfolio) if (photo.file) await appendPickedFile(form, "portfolio_images", photo.file);
  }
  if (draft.certificate) await appendPickedFile(form, "business_certificate", draft.certificate);
  if (draft.logo?.file) await appendPickedFile(form, "logo_image", draft.logo.file);
  if (draft.banner?.file) await appendPickedFile(form, "banner_image", draft.banner.file);
  if (sells(draft) && draft.shopPhoto?.file) await appendPickedFile(form, "shop_image", draft.shopPhoto.file);
  return form;
}

/* ---------- Coming back to it later ---------- */

/** Never written to the phone: identity and contact details, and files that may be gone tomorrow. */
type Unkept = "phone" | "address" | "latitude" | "longitude" | "ghanaCard" | "registration" | "certificate" | "logo" | "banner" | "shopPhoto" | "portfolio";
export type KeptApplication = { step: StepId; answers: Omit<ApplicationDraft, Unkept> };

const keptKey = (userId: string) => `odos_seller_application_${userId}`;

export function keepApplication(userId: string, step: StepId, draft: ApplicationDraft) {
  const { phone, address, latitude, longitude, ghanaCard, registration, certificate, logo, banner, shopPhoto, portfolio, ...answers } = draft;
  writeDevice(keptKey(userId), JSON.stringify({ step, answers } satisfies KeptApplication));
}

export function keptApplication(userId: string): KeptApplication | null {
  try {
    const kept = JSON.parse(readDevice(keptKey(userId)) ?? "null") as KeptApplication | null;
    return kept?.answers && Array.isArray(kept.answers.offerings) ? kept : null;
  } catch {
    return null;
  }
}

export const forgetApplication = (userId: string) => writeDevice(keptKey(userId), null);
