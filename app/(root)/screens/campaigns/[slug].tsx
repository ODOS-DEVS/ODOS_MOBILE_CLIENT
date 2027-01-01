import { productsWord } from "@/components/campaign/CampaignCard";
import { FilterBar } from "@/components/catalog/FilterBar";
import { ProductList } from "@/components/catalog/ProductList";
import SearchField from "@/components/search/SearchField";
import { Icon, Media, ScreenHeader, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useWhenOver } from "@/hooks/useCountdown";
import { useMerchandisingCampaignDetail, type MerchandisingCampaignItem } from "@/hooks/useMerchandisingCampaigns";
import { showWords, useFilteredProducts, useFilterStores } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { campaignTiming } from "@/utils/campaignTiming";
import { isGone } from "@/utils/fetchCache";
import { activeCount, needsEverything, SORTS, type ProductFilters } from "@/utils/productFilters";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

const SORTS_HERE = [...SORTS.slice(0, 1), ...SORTS.slice(2), { value: "discount" as const, label: "Biggest discount" }];

const longDay = (value: string) => new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

function Fact({ icon, children }: { icon: IconName; children: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={14} color={colors.muted} />
      <Txt variant="small" tabular>
        {children}
      </Txt>
    </View>
  );
}

/** The campaign's photo, what it is about, how long it has left and how much is in it. */
function CampaignTop({ campaign, vendors, inset, width }: { campaign: MerchandisingCampaignItem; vendors: number; inset: number; width: number }) {
  const timing = campaignTiming(campaign);
  const art = campaign.bannerImageUrl ?? campaign.thumbnailImageUrl;
  return (
    <View style={[styles.top, { paddingHorizontal: inset }]}>
      {art ? <Media source={art} name={campaign.title} width={width} style={styles.art} /> : null}
      {campaign.subtitle ? <Txt variant="subheading">{campaign.subtitle}</Txt> : null}
      {campaign.description ? (
        <Txt variant="label" weight="regular" color="muted">
          {campaign.description}
        </Txt>
      ) : null}
      <View style={styles.facts}>
        {timing ? <Fact icon="clock">{timing.label}</Fact> : null}
        {campaign.endsAt && !timing?.label.startsWith("Until") ? <Fact icon="calendar-range">{`Until ${longDay(campaign.endsAt)}`}</Fact> : null}
        {vendors > 1 ? <Fact icon="store">{`${vendors} shops`}</Fact> : null}
      </View>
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
  useWhenOver(campaign?.endsAt, () => void pages.refresh());
  // ODOS takes a campaign's page down the moment it ends.
  const finished = isGone(pages.problem);
  const narrowed = Boolean(words) || activeCount(filters) > 0;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title={campaign?.title ?? title} subtitle={campaign?.productCount ? productsWord(campaign.productCount) : undefined} />
      <ProductList
        {...pages}
        products={products}
        problem={finished ? null : pages.problem}
        isLoading={pages.isLoading || (pages.isCollecting && !products.length)}
        onRetry={pages.retry}
        onMore={() => void pages.loadMore()}
        onRefresh={() => void pages.refresh()}
        isLoadingMore={pages.isLoadingMore || pages.isCollecting}
        sourceScreen="campaign"
        endLabel={!pages.hasMore && products.length > 6 ? "That is everything in this campaign" : undefined}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        empty={
          finished
            ? {
                icon: "calendar-range",
                title: "This campaign has finished",
                message: "Everything in it is back at its usual price.",
                action: { label: "See all deals", onPress: () => router.push("/(root)/screens/deals") },
              }
            : narrowed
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
                  message: "Shops are still adding products to it.",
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
  top: { gap: 6, paddingTop: 4, paddingBottom: 16 },
  art: { aspectRatio: 2, borderRadius: radius.lg, borderCurve: "continuous", marginBottom: 6 },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 14, rowGap: 4, marginTop: 2 },
  fact: { flexDirection: "row", alignItems: "center", gap: 5 },
  search: { marginBottom: 10 },
});
