import { CampaignFact, productsWord, useCampaignInk } from "@/components/campaign/CampaignCard";
import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import SearchField from "@/components/search/SearchField";
import { Media, ScreenHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useMerchandisingCampaignDetail, type MerchandisingCampaignItem } from "@/hooks/useMerchandisingCampaigns";
import { showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { campaignTiming } from "@/utils/campaignTiming";
import { activeCount, needsEverything, SORTS, type ProductFilters } from "@/utils/productFilters";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

const SORTS_HERE = [...SORTS.slice(0, 1), ...SORTS.slice(2), { value: "discount" as const, label: "Biggest discount" }];

const longDay = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/** Over when its date has passed and the server counts nothing left. */
const isOver = ({ endsAt, secondsRemaining }: MerchandisingCampaignItem) => Boolean(endsAt && secondsRemaining <= 0 && Date.parse(endsAt) < Date.now());

function CampaignTop({ campaign, vendors, inset, width }: { campaign: MerchandisingCampaignItem; vendors: number; inset: number; width: number }) {
  const { fill, ink } = useCampaignInk(campaign.themeColor);
  const over = isOver(campaign);
  const timing = campaignTiming(campaign);
  const art = campaign.bannerImageUrl ?? campaign.thumbnailImageUrl;
  return (
    <View style={[styles.top, { paddingHorizontal: inset }]}>
      {art ? <Media source={art} name={campaign.title} width={width} style={styles.art} /> : null}
      <View style={[styles.tag, { backgroundColor: fill }]}>
        <Txt variant="small" weight="semibold" style={{ color: ink }}>
          {over ? "Ended" : campaign.isFeatured ? "Featured" : "Campaign"}
        </Txt>
      </View>
      <Txt variant="title">{campaign.title}</Txt>
      {campaign.subtitle ? <Txt color="muted">{campaign.subtitle}</Txt> : null}
      <View style={styles.facts}>
        {campaign.productCount ? <CampaignFact icon="package">{productsWord(campaign.productCount)}</CampaignFact> : null}
        {vendors > 1 ? <CampaignFact icon="store">{`${vendors} vendors`}</CampaignFact> : null}
        {campaign.endsAt ? <CampaignFact icon="calendar-range">{`${over ? "Ended" : "Until"} ${longDay(campaign.endsAt)}`}</CampaignFact> : null}
        {!over && timing?.urgent ? <CampaignFact icon="clock">{timing.label}</CampaignFact> : null}
      </View>
      {over ? (
        <Txt variant="label" weight="regular" color="muted">
          This event has finished. Products below are back at their usual prices.
        </Txt>
      ) : campaign.description ? (
        <Txt variant="label" weight="regular" color="muted">
          {campaign.description}
        </Txt>
      ) : null}
    </View>
  );
}

export default function CampaignScreen() {
  const { slug = "", title } = useLocalSearchParams<{ slug: string; title?: string }>();
  const { colors } = useTheme();
  const { width, horizontalPadding: pad } = useResponsive();
  const { stores, freeStores } = useFilterStores();
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<ProductFilters>({});
  const words = query.trim().toLowerCase();
  // The API pages a campaign but does not search it, so looking inside one needs all of it.
  const everything = needsEverything(filters) || Boolean(filters.store) || words.length > 0;
  const { campaign, ...pages } = useMerchandisingCampaignDetail(slug, everything);

  const vendors = useMemo(() => new Set(pages.products.map((product) => product.storeId).filter(Boolean)), [pages.products]);
  const kept = useFilteredProducts(pages.products, filters, freeStores);
  const products = useMemo(() => (words ? kept.filter((product) => product.title.toLowerCase().includes(words)) : kept), [kept, words]);
  const narrowed = Boolean(words) || activeCount(filters) > 0;
  const name = campaign?.title ?? title;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title={name} />
      <ProductList
        {...pages}
        products={products}
        isLoading={pages.isLoading || (pages.isCollecting && !products.length)}
        onRetry={pages.retry}
        onMore={() => void pages.loadMore()}
        onRefresh={() => void pages.refresh()}
        isLoadingMore={pages.isLoadingMore || pages.isCollecting}
        sourceScreen="campaign"
        endLabel={!pages.hasMore && products.length > 6 ? "You’ve seen everything in this campaign" : undefined}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        empty={
          narrowed
            ? {
                icon: "search-x",
                title: "Nothing matches that",
                message: "Try a different search, or clear the filters.",
                action: {
                  label: "Clear search and filters",
                  onPress: () => {
                    setQuery("");
                    setFilters({ sort: filters.sort });
                  },
                },
              }
            : {
                icon: "package-search",
                title: "Nothing in this campaign yet",
                message: "Vendors are still adding products to it.",
                action: { label: "See all deals", onPress: () => router.push("/(root)/screens/deals") },
              }
        }
        header={
          campaign ? (
            <>
              <CampaignTop campaign={campaign} vendors={pages.hasMore ? 0 : vendors.size} inset={pad} width={width - pad * 2} />
              {pages.products.length > 4 ? (
                <>
                  <View style={[styles.search, { paddingHorizontal: pad }]}>
                    <SearchField embedded value={query} onChangeText={setQuery} placeholder={`Search ${campaign.title}`} />
                  </View>
                  <FilterBar
                    filters={filters}
                    onChange={setFilters}
                    inset={pad}
                    options={{ stores: stores.filter(({ id }) => vendors.has(id)), sorts: SORTS_HERE }}
                    resultLabel={showWords(products.length, pages.hasMore)}
                  />
                </>
              ) : null}
            </>
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  top: { gap: 8, paddingTop: 4, paddingBottom: 24 },
  art: { aspectRatio: 16 / 9, borderRadius: radius.lg, marginBottom: 8 },
  tag: { alignSelf: "flex-start", borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 4 },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 6, marginVertical: 4 },
  search: { marginBottom: 12 },
});
