import { CampaignFact, productsWord, useCampaignInk } from "@/components/campaign/CampaignCard";
import { PageBar, PageIntro, type Cloth } from "@/components/catalog/PageIntro";
import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import SearchField from "@/components/search/SearchField";
import { Media, Txt } from "@/components/ui";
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

function CampaignTop({ campaign, colour, vendors, inset, width }: { campaign: MerchandisingCampaignItem; colour: Cloth; vendors: number; inset: number; width: number }) {
  const over = isOver(campaign);
  const timing = campaignTiming(campaign);
  const art = campaign.bannerImageUrl ?? campaign.thumbnailImageUrl;
  const { ink } = colour;
  const words = over ? "This event has finished. Products below are back at their usual prices." : campaign.description;
  return (
    <PageIntro title={campaign.title} message={campaign.subtitle} inset={inset} cloth={colour}>
      {words ? (
        <Txt variant="label" weight="medium" style={{ color: ink }}>
          {words}
        </Txt>
      ) : null}
      <View style={styles.facts}>
        {!over && timing ? (
          <CampaignFact icon="clock" ink={ink}>
            {timing.label}
          </CampaignFact>
        ) : null}
        {campaign.endsAt && (over || !timing?.label.startsWith("Until")) ? (
          <CampaignFact icon="calendar-range" ink={ink}>{`${over ? "Ended" : "Until"} ${longDay(campaign.endsAt)}`}</CampaignFact>
        ) : null}
        {campaign.productCount ? (
          <CampaignFact icon="package" ink={ink}>
            {productsWord(campaign.productCount)}
          </CampaignFact>
        ) : null}
        {vendors > 1 ? <CampaignFact icon="store" ink={ink}>{`${vendors} stores`}</CampaignFact> : null}
      </View>
      {art ? <Media source={art} name={campaign.title} width={width} style={styles.art} /> : null}
    </PageIntro>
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
  const colour = useCampaignInk(campaign ?? { slug });

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <PageBar cloth={colour} />
      <ProductList
        {...pages}
        products={products}
        isLoading={pages.isLoading || (pages.isCollecting && !products.length)}
        onRetry={pages.retry}
        onMore={() => void pages.loadMore()}
        onRefresh={() => void pages.refresh()}
        isLoadingMore={pages.isLoadingMore || pages.isCollecting}
        sourceScreen="campaign"
        endLabel={!pages.hasMore && products.length > 6 ? "That is everything in this event" : undefined}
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
              <CampaignTop campaign={campaign} colour={colour} vendors={pages.hasMore ? 0 : vendors.size} inset={pad} width={width - pad * 2} />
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
          ) : title ? (
            <PageIntro title={title} inset={pad} cloth={colour} />
          ) : null
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  art: { aspectRatio: 16 / 10, borderRadius: radius.xl, borderCurve: "continuous", marginTop: 6 },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 6 },
  search: { marginBottom: 12 },
});
