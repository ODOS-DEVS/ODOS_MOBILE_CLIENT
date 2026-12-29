import { apiJson } from "@/services/apiClient";
import type { BusinessOffering } from "@/types/store";
import type { VendorApplication } from "@/types/vendor";
import { resolveApiMediaUrl } from "@/utils/media";

type Token = string | null | undefined;

type ApplicationApi = {
  id: string;
  user_id: string;
  status: VendorApplication["status"];
  submitted_at: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
  offerings?: BusinessOffering[];
  business_name: string;
  business_category: string;
  business_description: string;
  phone_number: string;
  whatsapp_number: string | null;
  region: string;
  city: string;
  market_id: string | null;
  store_name: string;
  store_description: string | null;
  store_location: string | null;
  store_latitude?: number | null;
  store_longitude?: number | null;
  ghana_card_number: string | null;
  business_registration_number: string | null;
  logo_image_url: string | null;
  banner_image_url: string | null;
  shop_image_url: string | null;
  service_category_ids?: string[];
  service_areas?: string[];
  service_location_modes?: string[];
  years_experience?: number | null;
  qualifications?: string[];
  has_physical_premises?: boolean | null;
  portfolio_image_urls?: string[];
};

const toApplication = (read: ApplicationApi): VendorApplication => ({
  id: read.id,
  userId: read.user_id,
  status: read.status,
  submittedAt: read.submitted_at,
  reviewedAt: read.reviewed_at,
  rejectionReason: read.rejection_reason?.trim() || null,
  offerings: read.offerings?.length ? read.offerings : ["products"],
  businessName: read.business_name,
  businessCategory: read.business_category,
  businessDescription: read.business_description,
  phoneNumber: read.phone_number,
  whatsappNumber: read.whatsapp_number,
  region: read.region,
  city: read.city,
  marketId: read.market_id,
  storeName: read.store_name,
  storeDescription: read.store_description ?? "",
  storeLocation: read.store_location ?? "",
  storeLatitude: read.store_latitude ?? null,
  storeLongitude: read.store_longitude ?? null,
  ghanaCardNumber: read.ghana_card_number ?? "",
  businessRegistrationNumber: read.business_registration_number ?? "",
  logoImage: resolveApiMediaUrl(read.logo_image_url) ?? null,
  bannerImage: resolveApiMediaUrl(read.banner_image_url) ?? null,
  shopImage: resolveApiMediaUrl(read.shop_image_url) ?? null,
  serviceCategoryIds: read.service_category_ids ?? [],
  serviceAreas: read.service_areas ?? [],
  serviceLocationModes: read.service_location_modes ?? [],
  yearsExperience: read.years_experience ?? null,
  qualifications: read.qualifications ?? [],
  hasPhysicalPremises: read.has_physical_premises ?? null,
  portfolioImages: (read.portfolio_image_urls ?? []).map((url) => resolveApiMediaUrl(url) ?? url),
});

export async function getMyApplication(accessToken: Token): Promise<VendorApplication | null> {
  const read = await apiJson<ApplicationApi | null>("/vendor/applications/me", { accessToken });
  return read ? toApplication(read) : null;
}

export async function sendApplication(accessToken: Token, form: FormData): Promise<VendorApplication> {
  return toApplication(await apiJson<ApplicationApi>("/vendor/applications", { method: "POST", accessToken, body: form }));
}

/** The shelves shoppers browse, so a shop is filed under one they can reach. */
export function getBusinessCategories(accessToken: Token) {
  return apiJson<{ slug: string; title: string; subtitle: string | null }[]>("/vendor/applications/categories", { accessToken });
}
