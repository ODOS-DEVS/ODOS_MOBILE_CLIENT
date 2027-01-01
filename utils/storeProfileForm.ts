import type { ManagedStoreProfile, ManagedStoreUpdateInput } from "@/types/store";
import { hasStoreCoordinates } from "@/utils/location";
import { extractPhoneDigits } from "@/utils/phone";
import { normalizeStoreSocialLinks, normalizeWhatsappUrl } from "@/utils/social";
import type { BusinessHoursMap } from "@/utils/storeHours";

export const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The API's limits, so the form can say so before the save does. */
export const STORE_NAME_MIN = 2;
export const STORE_DESCRIPTION_MIN = 12;
export const STORE_DESCRIPTION_MAX = 255;
export const VACATION_MESSAGE_MAX = 500;

/** Everything on the store profile page. Photos are the newly picked ones only. */
export type StoreProfileForm = Omit<ManagedStoreUpdateInput, "logoImage" | "bannerImage" | "vacationMessage"> & {
  vacationMessage: string;
  logoImage: string;
  bannerImage: string;
};

export type StoreLinkField =
  | "instagramUrl"
  | "facebookUrl"
  | "tiktokUrl"
  | "twitterUrl"
  | "websiteUrl"
  | "whatsappUrl";

export type StoreProfileErrors = Partial<Record<keyof StoreProfileForm, string>>;

/** Sunday off, nine to five otherwise: the website's starting point. */
export const DEFAULT_HOURS: BusinessHoursMap = Object.fromEntries(
  ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"].map((day) => [
    day,
    { open: "09:00", close: "17:00", closed: day === "sunday" },
  ]),
);

/**
 * The form as the store is now. Every field the save sends starts from the stored
 * value, because the API clears any it is not given.
 */
export function storeProfileForm(store: ManagedStoreProfile): StoreProfileForm {
  return {
    name: store.name,
    description: store.description,
    category: store.category,
    marketId: store.marketId ?? "",
    location: store.location ?? "",
    phone: store.phone ?? "",
    latitude: store.latitude ?? null,
    longitude: store.longitude ?? null,
    instagramUrl: store.instagramUrl ?? "",
    facebookUrl: store.facebookUrl ?? "",
    tiktokUrl: store.tiktokUrl ?? "",
    twitterUrl: store.twitterUrl ?? "",
    whatsappUrl: store.whatsappUrl ?? "",
    websiteUrl: store.websiteUrl ?? "",
    region: store.region,
    city: store.city,
    logoImage: "",
    bannerImage: "",
    audienceSlugs: store.audienceSlugs ?? [],
    isOnVacation: Boolean(store.isOnVacation),
    vacationMessage: store.vacationMessage ?? "",
    businessHours: store.businessHours ?? null,
    email: store.email ?? "",
    contactPublic: store.contactPublic,
  };
}

const LINK_HELP: Record<StoreLinkField, string> = {
  instagramUrl: "Enter your Instagram name or link.",
  facebookUrl: "Enter your Facebook page name or link.",
  tiktokUrl: "Enter your TikTok name or link.",
  twitterUrl: "Enter your X name or link.",
  websiteUrl: "Enter a web address, such as yourshop.com.",
  whatsappUrl: "Enter your WhatsApp number or wa.me link.",
};

/**
 * The link as it will be saved, or null when the text can't be read as one.
 * What is already stored is left as it is.
 */
function readLink(field: StoreLinkField, text: string, stored?: string | null): string | null {
  const value = text.trim();
  if (!value) return "";
  if (value === stored?.trim()) return value;
  if (field === "whatsappUrl") return normalizeWhatsappUrl(value);
  return normalizeStoreSocialLinks({ [field]: value })[field] ?? null;
}

const LINK_FIELDS = Object.keys(LINK_HELP) as StoreLinkField[];
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** The save, or what to put right first. A link we can't read is an error, never a blank. */
export function readStoreProfileForm(
  form: StoreProfileForm,
  store: ManagedStoreProfile,
): { errors: StoreProfileErrors; input: ManagedStoreUpdateInput } {
  const errors: StoreProfileErrors = {};
  const description = form.description.trim();

  if (form.name.trim().length < STORE_NAME_MIN) errors.name = "Your shop name needs at least 2 characters.";
  if (description.length < STORE_DESCRIPTION_MIN) {
    errors.description = "The description needs at least 12 characters.";
  } else if (description.length > STORE_DESCRIPTION_MAX) {
    errors.description = `Your description is ${description.length} characters. Shorten it to 255 or fewer.`;
  }
  if (!form.category.trim()) errors.category = "Choose your business category.";
  if (!form.region.trim()) errors.region = "Choose your region.";
  if (form.city.trim().length < 2) errors.city = "Choose your city or town.";
  if (form.email.trim() && !EMAIL_SHAPE.test(form.email.trim())) {
    errors.email = "Enter a full email address, or leave this empty.";
  }
  // A landline or a number abroad is fine for a shop, as on the server; one already saved is left alone.
  const phone = form.phone.trim();
  const digits = extractPhoneDigits(phone).length;
  if (phone && phone !== (store.phone ?? "").trim()) {
    if (!/^\+?[\d\s().-]+$/.test(phone) || digits > 15) errors.phone = "Enter one phone number, digits only.";
    else if (digits < 9) errors.phone = "Enter the full phone number, or leave this empty.";
  }
  if (form.latitude != null && !hasStoreCoordinates(form.latitude, form.longitude)) {
    errors.location = "Pin your shop again, or clear the pin.";
  }

  const links = {} as Record<StoreLinkField, string>;
  for (const field of LINK_FIELDS) {
    const link = readLink(field, form[field], store[field]);
    if (link === null) errors[field] = LINK_HELP[field];
    else if (link.length > 255) errors[field] = "This link is too long. Use a shorter one.";
    links[field] = link ?? form[field];
  }

  const badDay = Object.values(form.businessHours ?? {}).some(
    (day) => !day.closed && (!TIME.test(day.open ?? "") || !TIME.test(day.close ?? "")),
  );
  if (badDay) errors.businessHours = "Set an opening and a closing time for each day you are open.";

  return {
    errors,
    input: {
      ...form,
      ...links,
      name: form.name.trim(),
      description,
      category: form.category.trim(),
      region: form.region.trim(),
      city: form.city.trim(),
      logoImage: form.logoImage || undefined,
      bannerImage: form.bannerImage || undefined,
    },
  };
}
