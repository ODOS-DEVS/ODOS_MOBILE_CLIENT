import { apiJson } from "@/services/apiClient";
import type { StoreSection } from "@/types/vendor";
import { cedisWire } from "@/utils/priceInput";
import { resolveApiMediaUrl } from "@/utils/media";
import { appendPickedFile, type PickedFile } from "@/utils/sellerFiles";

type Token = string | null | undefined;
const picture = (url?: string | null) => resolveApiMediaUrl(url) ?? url ?? null;

/* ---------- Campaigns ---------- */

export type Campaign = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  description: string | null;
  imageUrl: string | null;
  startsAt: string | null;
  endsAt: string | null;
  closesAt: string | null;
  open: boolean;
  needsPrice: boolean;
  minDiscount: number | null;
};

export type CampaignEntry = {
  id: string;
  productId: string;
  productTitle: string;
  imageUrl: string | null;
  price: number | null;
  oldPrice: number | null;
  discount: number | null;
  status: string;
  reviewNotes: string | null;
  createdAt: string;
};

type CampaignApi = {
  id: string;
  slug: string;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  banner_image_url?: string | null;
  thumbnail_image_url?: string | null;
  starts_at?: string | null;
  ends_at?: string | null;
  submission_closes_at?: string | null;
  accepts_submissions?: boolean;
  requires_proposed_price?: boolean;
  min_discount_percent?: number | null;
};

const campaign = (read: CampaignApi): Campaign => ({
  id: read.id,
  slug: read.slug,
  title: read.title,
  subtitle: read.subtitle ?? null,
  description: read.description ?? null,
  imageUrl: picture(read.banner_image_url || read.thumbnail_image_url),
  startsAt: read.starts_at ?? null,
  endsAt: read.ends_at ?? null,
  closesAt: read.submission_closes_at ?? null,
  open: read.accepts_submissions ?? false,
  needsPrice: read.requires_proposed_price ?? false,
  minDiscount: read.min_discount_percent || null,
});

export async function getOpenCampaigns(accessToken: Token) {
  return (await apiJson<CampaignApi[]>("/vendor/merchandising-campaigns/open", { accessToken })).map(campaign);
}

type EntryApi = {
  id: string;
  product_id: string;
  product_title: string;
  product_image_url?: string | null;
  proposed_price?: number | null;
  proposed_old_price?: number | null;
  discount_percent?: number | null;
  status: string;
  review_notes?: string | null;
  created_at: string;
};

export async function getCampaign(accessToken: Token, slug: string): Promise<{ campaign: Campaign; entries: CampaignEntry[] }> {
  const read = await apiJson<{ campaign: CampaignApi; submissions: EntryApi[] }>(
    `/vendor/merchandising-campaigns/${encodeURIComponent(slug)}/workspace`,
    { accessToken },
  );
  return {
    campaign: campaign(read.campaign),
    entries: read.submissions.map((entry) => ({
      id: entry.id,
      productId: entry.product_id,
      productTitle: entry.product_title,
      imageUrl: picture(entry.product_image_url),
      price: entry.proposed_price ?? null,
      oldPrice: entry.proposed_old_price ?? null,
      discount: entry.discount_percent ?? null,
      status: entry.status,
      reviewNotes: entry.review_notes ?? null,
      createdAt: entry.created_at,
    })),
  };
}

export type CampaignResult = {
  submitted: number;
  rejected: number;
  outcomes: { product_id: string; accepted: boolean; detail?: string | null }[];
};

export function submitToCampaign(accessToken: Token, slug: string, items: { productId: string; price: number | null }[]) {
  return apiJson<CampaignResult>(`/vendor/merchandising-campaigns/${encodeURIComponent(slug)}/submissions`, {
    method: "POST",
    accessToken,
    json: { items: items.map((item) => ({ product_id: item.productId, proposed_price: item.price === null ? null : cedisWire(item.price) })) },
  });
}

/* ---------- Storefront sections ---------- */

type SectionApi = {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  cover_image_url?: string | null;
  sort_order: number;
  is_active: boolean;
  product_count?: number;
};

const section = (read: SectionApi): StoreSection => ({
  id: read.id,
  title: read.title,
  slug: read.slug,
  description: read.description ?? "",
  coverImageUrl: picture(read.cover_image_url),
  sortOrder: read.sort_order,
  isActive: read.is_active,
  productCount: read.product_count ?? 0,
});
const at = (id: string, rest = "") => `/vendor/store/sections/${encodeURIComponent(id)}${rest}`;

export async function getSections(accessToken: Token) {
  return (await apiJson<SectionApi[]>("/vendor/store/sections", { accessToken })).map(section);
}

/** Names to offer a shop whose storefront has no sections. */
export async function getSectionIdeas(accessToken: Token) {
  return (await apiJson<{ titles: string[] }>("/vendor/store/sections/starter-suggestions", { accessToken })).titles;
}

export async function addSection(accessToken: Token, title: string) {
  return section(await apiJson<SectionApi>("/vendor/store/sections", { method: "POST", accessToken, json: { title } }));
}

export async function changeSection(accessToken: Token, id: string, changes: { title?: string; description?: string; isActive?: boolean }) {
  const { isActive, ...rest } = changes;
  return section(
    await apiJson<SectionApi>(at(id), { method: "PATCH", accessToken, json: { ...rest, ...(isActive === undefined ? {} : { is_active: isActive }) } }),
  );
}

export function removeSection(accessToken: Token, id: string) {
  return apiJson<void>(at(id), { method: "DELETE", accessToken });
}

export async function orderSections(accessToken: Token, ids: string[]) {
  return (await apiJson<SectionApi[]>("/vendor/store/sections/reorder", { method: "POST", accessToken, json: { section_ids: ids } })).map(section);
}

export function getSectionProducts(accessToken: Token, id: string) {
  return apiJson<string[]>(at(id, "/products"), { accessToken });
}

/** Sends the whole section, so a product that was unticked leaves it. */
export async function setSectionProducts(accessToken: Token, id: string, productIds: string[]) {
  return section(await apiJson<SectionApi>(at(id, "/products"), { method: "PUT", accessToken, json: { product_ids: productIds } }));
}

export async function setSectionCover(accessToken: Token, id: string, photo: PickedFile) {
  const form = new FormData();
  await appendPickedFile(form, "cover_image", photo);
  return section(await apiJson<SectionApi>(at(id, "/cover"), { method: "POST", accessToken, body: form }));
}
