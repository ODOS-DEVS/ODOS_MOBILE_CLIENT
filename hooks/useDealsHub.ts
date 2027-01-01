import { rewardWords, rewriteMoneyText } from "@/utils/moneyText";
import { API_BASE_URL } from "@/constants/auth";
import { mapProduct, type CatalogProductItem, type ProductApiItem } from "@/hooks/useCatalog";
import { useCachedQuery } from "@/hooks/useCachedQuery";
import { mapFlashSaleEvent, type FlashSaleEventApiItem, type FlashSaleEventItem } from "@/hooks/useFlashSaleEvents";
import { mapCampaign, type CampaignApiItem, type MerchandisingCampaignItem } from "@/hooks/useMerchandisingCampaigns";
import { mapPromoBanner, type PromoBannerApiItem, type PromoBannerItem } from "@/hooks/usePromoBanners";
import type { StoreVoucherOffer } from "@/hooks/useVouchers";
import { useMemo } from "react";

export type DealsHubSection = {
  key: string;
  title: string;
  subtitle?: string | null;
  kind: string;
  slug?: string | null;
};

export type DealsHubPayload = {
  banners: PromoBannerItem[];
  flashEvents: FlashSaleEventItem[];
  promotions: StoreVoucherOffer[];
  dealProducts: CatalogProductItem[];
  campaigns: MerchandisingCampaignItem[];
  sections: DealsHubSection[];
};

type PromotionApiItem = {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  issuer_name?: string | null;
  scope: StoreVoucherOffer["scope"];
  availability: StoreVoucherOffer["availability"];
  store_id?: string | null;
  store_name?: string | null;
  reward_text: string;
  min_subtotal?: number | null;
  max_discount?: number | null;
  chosen_products_only?: boolean;
  expires_at?: string | null;
  claimed?: boolean;
  campaign_tag?: string | null;
  discount_type?: string | null;
  approval_status?: string | null;
};

type DealsHubApi = {
  banners?: PromoBannerApiItem[];
  flash_events?: FlashSaleEventApiItem[];
  promotions?: PromotionApiItem[];
  deal_products?: ProductApiItem[];
  campaigns?: CampaignApiItem[];
  sections?: DealsHubSection[];
};

const mapPromotion = (item: PromotionApiItem): StoreVoucherOffer => ({
  id: item.id,
  code: item.code,
  title: item.title,
  description: item.description ? rewriteMoneyText(item.description) : undefined,
  issuerName: item.issuer_name,
  scope: item.scope,
  availability: item.availability,
  storeId: item.store_id,
  storeName: item.store_name,
  rewardText: rewardWords(item.reward_text),
  minSubtotal: Number(item.min_subtotal ?? 0),
  maxDiscount: item.max_discount,
  chosenProductsOnly: item.chosen_products_only,
  expiresAt: item.expires_at,
  claimed: Boolean(item.claimed),
  campaignTag: item.campaign_tag,
  discountType: item.discount_type,
  approvalStatus: item.approval_status,
});

/** Everything on offer right now, in one answer. Home and the deals page read the same one. */
export function useDealsHub({ enabled = true }: { enabled?: boolean } = {}) {
  const { data, isLoading, problem, errorKind, refresh } = useCachedQuery<DealsHubApi>(
    enabled ? `${API_BASE_URL}/catalog/deals-hub` : null,
    { staleTimeMs: 60_000 },
  );
  const hub = useMemo<DealsHubPayload | null>(
    () =>
      data
        ? {
            banners: (data.banners ?? []).map(mapPromoBanner),
            flashEvents: (data.flash_events ?? []).map(mapFlashSaleEvent),
            promotions: (data.promotions ?? []).map(mapPromotion),
            dealProducts: (data.deal_products ?? []).map(mapProduct),
            campaigns: (data.campaigns ?? []).map(mapCampaign),
            sections: data.sections ?? [],
          }
        : null,
    [data],
  );
  return { data: hub, isLoading, problem, errorKind, refresh };
}
