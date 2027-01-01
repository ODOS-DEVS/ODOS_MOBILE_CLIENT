import { API_BASE_URL } from "@/constants/auth";
import {
  buildHeaders,
  parseErrorMessage,
  parseResponse,
  requireAccessToken,
} from "@/services/sellerRequest";
import type {
  BusinessOffering,
  ManagedStoreProfile,
  ManagedStoreUpdateInput,
} from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { appendImageToFormData, resolveApiMediaUrl } from "@/utils/media";
import { appendPickedFile } from "@/utils/sellerFiles";
import type { PickedFile } from "@/utils/sellerFiles";

type StoreProfileApi = {
  id: string;
  vendor_id?: string;
  name?: string;
  slug?: string;
  description?: string;
  category?: string;
  market_id?: string | null;
  location?: string | null;
  phone?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  instagram_url?: string | null;
  facebook_url?: string | null;
  tiktok_url?: string | null;
  twitter_url?: string | null;
  whatsapp_url?: string | null;
  website_url?: string | null;
  region?: string;
  city?: string;
  banner_image_url?: string | null;
  logo_image_url?: string | null;
  audience_slugs?: string[] | null;
  status?: string;
  is_on_vacation?: boolean;
  vacation_message?: string | null;
  business_hours?: Record<string, { open?: string; close?: string; closed?: boolean }> | null;
  email?: string | null;
  contact_public?: boolean;
  contact_confirmed_at?: string | null;
  offerings?: string[] | null;
  provider_verification?: string;
  verification_status?: string;
  verified_at?: string | null;
  has_business_certificate?: boolean;
};

/** A store from before offerings existed sold products, which is also what the API assumes. */
function normalizeOfferings(raw?: string[] | null): BusinessOffering[] {
  const known = (raw ?? []).filter(
    (entry): entry is BusinessOffering => entry === "products" || entry === "services",
  );
  return known.length ? known : ["products"];
}

function mapStore(payload: StoreProfileApi): ManagedStoreProfile {
  return {
    id: payload.id,
    vendorId: payload.vendor_id ?? "",
    name: payload.name ?? "",
    slug: payload.slug ?? "",
    description: payload.description ?? "",
    category: payload.category ?? "",
    marketId: payload.market_id ?? undefined,
    location: payload.location ?? undefined,
    phone: payload.phone ?? undefined,
    latitude: payload.latitude ?? undefined,
    longitude: payload.longitude ?? undefined,
    instagramUrl: payload.instagram_url ?? undefined,
    facebookUrl: payload.facebook_url ?? undefined,
    tiktokUrl: payload.tiktok_url ?? undefined,
    twitterUrl: payload.twitter_url ?? undefined,
    whatsappUrl: payload.whatsapp_url ?? undefined,
    websiteUrl: payload.website_url ?? undefined,
    region: payload.region ?? "",
    city: payload.city ?? "",
    bannerImage: payload.banner_image_url ?? undefined,
    logoImage: payload.logo_image_url ?? undefined,
    audienceSlugs: payload.audience_slugs ?? undefined,
    status: (payload.status as ManagedStoreProfile["status"]) ?? "draft",
    isOnVacation: Boolean(payload.is_on_vacation),
    vacationMessage: payload.vacation_message ?? null,
    businessHours: payload.business_hours ?? null,
    email: payload.email ?? undefined,
    contactPublic: Boolean(payload.contact_public),
    contactConfirmedAt: payload.contact_confirmed_at ?? undefined,
    offerings: normalizeOfferings(payload.offerings),
    providerVerification: payload.provider_verification ?? "unverified",
    verificationStatus:
      payload.verification_status === "verified" || payload.verification_status === "pending"
        ? payload.verification_status
        : "unverified",
    verifiedAt: payload.verified_at ?? undefined,
    hasBusinessCertificate: Boolean(payload.has_business_certificate),
  };
}

export async function fetchVendorStore(session: VendorSessionContext) {
  const accessToken = requireAccessToken(session);
  const response = await fetch(`${API_BASE_URL}/vendor/store`, {
    headers: buildHeaders(accessToken),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await parseResponse<StoreProfileApi>(response);
  return payload ? mapStore(payload) : null;
}

export async function updateVendorStore(
  session: VendorSessionContext,
  input: ManagedStoreUpdateInput,
) {
  const accessToken = requireAccessToken(session);
  const formData = new FormData();
  formData.append("name", input.name);
  formData.append("description", input.description);
  formData.append("category", input.category);
  formData.append("region", input.region);
  formData.append("city", input.city);
  // Everything below is sent even when blank: the API clears whatever is left out,
  // so a field this form forgot would be a field the shop loses.
  formData.append("market_id", input.marketId.trim());
  formData.append("location", input.location.trim());
  formData.append("phone", input.phone.trim());
  formData.append("email", input.email.trim());
  formData.append("contact_public", input.contactPublic ? "true" : "false");
  formData.append("latitude", input.latitude == null ? "" : String(input.latitude));
  formData.append("longitude", input.longitude == null ? "" : String(input.longitude));
  formData.append("instagram_url", input.instagramUrl.trim());
  formData.append("facebook_url", input.facebookUrl.trim());
  formData.append("tiktok_url", input.tiktokUrl.trim());
  formData.append("twitter_url", input.twitterUrl.trim());
  formData.append("whatsapp_url", input.whatsappUrl.trim());
  formData.append("website_url", input.websiteUrl.trim());
  formData.append("audience_slugs", input.audienceSlugs.join(", "));
  if (typeof input.isOnVacation === "boolean") {
    formData.append("is_on_vacation", input.isOnVacation ? "true" : "false");
  }
  formData.append("vacation_message", input.vacationMessage?.trim() ?? "");
  if (input.businessHours) {
    formData.append("business_hours", JSON.stringify(input.businessHours));
  }
  await appendImageToFormData(formData, "logo_image", input.logoImage, "store-logo");
  await appendImageToFormData(formData, "banner_image", input.bannerImage, "store-banner");

  const response = await fetch(`${API_BASE_URL}/vendor/store`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await parseResponse<StoreProfileApi>(response);
  if (!payload) {
    throw new Error("Your shop didn’t save. Try again.");
  }
  return mapStore(payload);
}

/** Sends the certificate a person at ODOS reads before the shop gets its badge. */
export async function uploadBusinessCertificate(session: VendorSessionContext, file: PickedFile) {
  const accessToken = requireAccessToken(session);
  const formData = new FormData();
  await appendPickedFile(formData, "certificate", file);
  const response = await fetch(`${API_BASE_URL}/vendor/store/certificate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${accessToken}` },
    body: formData,
  });
  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }
  const payload = await parseResponse<StoreProfileApi>(response);
  if (!payload) {
    throw new Error("We couldn't confirm the upload. Open this page again to check.");
  }
  return mapStore(payload);
}

export type VendorCampaignOptIn = {
  id: string;
  campaignId: string;
  campaignSlug: string;
  campaignTitle: string;
  campaignEnded: boolean;
  productId: string;
  productTitle: string;
  productImageUrl?: string;
  proposedPrice?: number | null;
  proposedOldPrice?: number | null;
  status: string;
  reviewNotes?: string | null;
  unitsSoldSinceApproval?: number | null;
  createdAt: string;
  updatedAt: string;
};

type VendorCampaignOptInApi = {
  id: string;
  campaign_id?: string;
  campaign_slug?: string;
  campaign_title?: string;
  campaign_ended?: boolean;
  product_id?: string;
  product_title?: string;
  product_image_url?: string | null;
  proposed_price?: number | null;
  proposed_old_price?: number | null;
  status?: string;
  review_notes?: string | null;
  units_sold_since_approval?: number | null;
  created_at?: string;
  updated_at?: string;
};

export async function fetchVendorCampaignOptIns(session: VendorSessionContext) {
  const accessToken = requireAccessToken(session);
  const response = await fetch(`${API_BASE_URL}/vendor/merchandising-campaign-opt-ins`, {
    headers: buildHeaders(accessToken),
  });

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response));
  }

  const payload = await parseResponse<VendorCampaignOptInApi[]>(response);
  return (
    payload?.map(
      (row): VendorCampaignOptIn => ({
        id: row.id,
        campaignId: String(row.campaign_id ?? ""),
        campaignSlug: row.campaign_slug ?? "",
        campaignTitle: row.campaign_title ?? "Campaign",
        campaignEnded: Boolean(row.campaign_ended),
        productId: row.product_id ?? "",
        productTitle: row.product_title ?? row.product_id ?? "",
        productImageUrl: resolveApiMediaUrl(row.product_image_url),
        proposedPrice: row.proposed_price,
        proposedOldPrice: row.proposed_old_price,
        status: row.status ?? "pending",
        reviewNotes: row.review_notes,
        unitsSoldSinceApproval: row.units_sold_since_approval,
        createdAt: row.created_at ?? new Date().toISOString(),
        updatedAt: row.updated_at ?? new Date().toISOString(),
      }),
    ) ?? []
  );
}
