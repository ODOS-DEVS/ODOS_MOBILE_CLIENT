import { CampaignCard } from "@/components/campaign/CampaignCard";
import { PageSection } from "@/components/catalog/PageSection";
import { ProductList } from "@/components/catalog/ProductList";
import { OfferShelf } from "@/components/deals/OfferShelf";
import { ComingSales, RunningSales } from "@/components/deals/SaleEvents";
import { Shelf } from "@/components/home/HomeSection";
import { Chip, ChipRow, IconButton, ScreenHeader, SectionHeader } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useDealProducts } from "@/hooks/useDealProducts";
import { useDealsHub } from "@/hooks/useDealsHub";
import { useUpcomingFlashSaleEvents } from "@/hooks/useFlashSaleEvents";
import { countWords } from "@/hooks/useProductFilters";
import { useResponsive } from "@/styles/responsive";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

/** How deep a cut has to be. One tap, because it is the first thing a bargain hunter asks. */
const DEPTHS = [10, 25, 50];

/** Everything on offer: sales that are running, sales to come, codes, shopping events, then each price cut. */
export default function DealsScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad } = useResponsive();
  const { data, isLoading, problem, refresh } = useDealsHub();
  const coming = useUpcomingFlashSaleEvents();
  const [least, setLeast] = useState<number>();
  const pages = useDealProducts({ minDiscountPercent: least });
  const [isRefreshing, setIsRefreshing] = useState(false);

  // The hub's picks lead, and the rest follow without repeating them.
  const products = useMemo(() => {
    if (least) return pages.products;
    const picks = data?.dealProducts ?? [];
    const seen = new Set(picks.map((product) => product.id));
    return [...picks, ...pages.products.filter((product) => !seen.has(product.id))];
  }, [data?.dealProducts, least, pages.products]);

  // The hub names its own sections, so a renamed one reads the same here as on the website.
  const named = (kind: string, title: string, subtitle?: string) => {
    const section = data?.sections.find((item) => item.kind === kind);
    return { title: section?.title ?? title, description: section?.subtitle ?? subtitle };
  };

  const pull = async () => {
    setIsRefreshing(true);
    await Promise.all([refresh(), coming.refresh(), pages.refresh()]);
    setIsRefreshing(false);
  };

  const events = data?.flashEvents ?? [];
  const offers = data?.promotions ?? [];
  const campaigns = data?.campaigns ?? [];
  const nothing = !events.length && !coming.events.length && !offers.length && !campaigns.length;
  const card = Math.min(width - pad * 2, 280);
  const waiting = isLoading || pages.isLoading;
  const failed = problem && pages.problem ? problem : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader
        title="Deals"
        subtitle={waiting || !products.length ? undefined : countWords(products.length, pages.hasMore)}
        actions={<IconButton icon="search" label="Search" onPress={() => router.push("/(root)/screens/search")} />}
      />
      <ProductList
        products={products}
        isLoading={waiting}
        problem={failed}
        onRetry={() => void pull()}
        isLoadingMore={pages.isLoadingMore}
        moreProblem={pages.moreProblem}
        onMore={() => void pages.loadMore()}
        isRefreshing={isRefreshing}
        onRefresh={() => void pull()}
        sourceScreen="deals"
        isChanging={pages.isChanging}
        empty={
          least
            ? { icon: "tag", title: `Nothing at ${least}% off right now`, message: "Try a smaller cut.", action: { label: "Show all price cuts", onPress: () => setLeast(undefined) }, compact: true }
            : nothing
            ? {
                icon: "badge-percent",
                title: "No deals running right now",
                message: "Shops add discounts and promo codes all the time. Check back soon.",
                action: { label: "Browse products", onPress: () => router.push("/(root)/screens/products") },
              }
            : { icon: "tag", title: "No price cuts right now", message: "Shops change their prices all the time.", compact: true }
        }
        header={
          <>
            {events.length ? (
              <View style={styles.running}>
                <RunningSales events={events} inset={pad} />
              </View>
            ) : null}
            {coming.events.length ? (
              <PageSection title="Coming up" description="Get a reminder just before they start." inset={pad}>
                <ComingSales events={coming.events} inset={pad} />
              </PageSection>
            ) : null}
            {offers.length ? (
              <PageSection {...named("vouchers", "Promo codes", "Save a code and use it at checkout.")} inset={pad}>
                <OfferShelf offers={offers} inset={pad} />
              </PageSection>
            ) : null}
            {campaigns.length ? (
              <PageSection
                {...named("campaigns", "Campaigns")}
                inset={pad}
                onAction={() => router.push("/(root)/screens/campaigns")}
              >
                <Shelf inset={pad}>
                  {campaigns.map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} width={campaigns.length > 1 ? card : width - pad * 2} sourceScreen="deals" />
                  ))}
                </Shelf>
              </PageSection>
            ) : null}
            {products.length || waiting || least ? (
              <>
                <View style={{ paddingHorizontal: pad }}>
                  <SectionHeader {...named("products", "Price cuts")} />
                </View>
                <ChipRow inset={pad} style={styles.depths}>
                  <Chip label="All" selected={!least} onPress={() => setLeast(undefined)} />
                  {DEPTHS.map((percent) => (
                    <Chip key={percent} label={`${percent}% off or more`} selected={percent === least} onPress={() => setLeast(percent)} />
                  ))}
                </ChipRow>
              </>
            ) : null}
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  running: { marginTop: 4, marginBottom: 26 },
  depths: { marginBottom: 16 },
});
