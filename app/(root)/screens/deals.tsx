import { CampaignCard } from "@/components/campaign/CampaignCard";
import { PageIntro } from "@/components/catalog/PageIntro";
import { PageSection } from "@/components/catalog/PageSection";
import { ProductList } from "@/components/catalog/ProductList";
import { OfferShelf } from "@/components/deals/OfferShelf";
import { ComingSales, RunningSales } from "@/components/deals/SaleEvents";
import { Shelf } from "@/components/home/HomeSection";
import { IconButton, ScreenHeader, SectionHeader } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useDealProducts } from "@/hooks/useDealProducts";
import { useDealsHub } from "@/hooks/useDealsHub";
import { useUpcomingFlashSaleEvents } from "@/hooks/useFlashSaleEvents";
import { useResponsive } from "@/styles/responsive";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

/** Everything on offer: sales that are running, sales to come, codes, shopping events, then each price cut. */
export default function DealsScreen() {
  const { colors } = useTheme();
  const { width, horizontalPadding: pad } = useResponsive();
  const { data, isLoading, problem, refresh } = useDealsHub();
  const coming = useUpcomingFlashSaleEvents();
  const pages = useDealProducts({});
  const [isRefreshing, setIsRefreshing] = useState(false);

  // The hub's picks lead, and the rest follow without repeating them.
  const products = useMemo(() => {
    const picks = data?.dealProducts ?? [];
    const seen = new Set(picks.map((product) => product.id));
    return [...picks, ...pages.products.filter((product) => !seen.has(product.id))];
  }, [data?.dealProducts, pages.products]);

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
  const card = Math.min(width - pad * 2, 340);
  const failed = problem && pages.problem ? problem : null;

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader actions={<IconButton icon="search" label="Search" onPress={() => router.push("/(root)/screens/search")} />} />
      <ProductList
        products={products}
        isLoading={isLoading || pages.isLoading}
        problem={failed}
        onRetry={() => void pull()}
        isLoadingMore={pages.isLoadingMore}
        moreProblem={pages.moreProblem}
        onMore={() => void pages.loadMore()}
        isRefreshing={isRefreshing}
        onRefresh={() => void pull()}
        sourceScreen="deals"
        empty={
          nothing
            ? {
                icon: "badge-percent",
                title: "No deals running right now",
                message: "Stores add discounts and promo codes all the time. Check back soon.",
                action: { label: "Browse products", onPress: () => router.push("/(root)/screens/products") },
              }
            : { icon: "tag", title: "No price cuts right now", message: "Stores change their prices all the time.", compact: true }
        }
        header={
          <>
            <PageIntro title="Deals" message="Flash sales, promo codes and price cuts. Every price is set by the store or by an ODOS sale." inset={pad} />
            {events.length ? (
              <PageSection title="Flash sales" description="Reduced until the clock runs out." inset={pad}>
                <RunningSales events={events} inset={pad} width={width} />
              </PageSection>
            ) : null}
            {coming.events.length ? (
              <PageSection title="Coming up" description="Flash sales that haven’t started yet. Ask to be told when they do." inset={pad}>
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
                {...named("campaigns", "Campaigns", "Shopping events running on ODOS right now.")}
                inset={pad}
                actionLabel="All campaigns"
                onAction={() => router.push("/(root)/screens/campaigns")}
              >
                <Shelf inset={pad} gap={16}>
                  {campaigns.map((campaign) => (
                    <CampaignCard key={campaign.id} campaign={campaign} width={campaigns.length > 1 ? card : width - pad * 2} sourceScreen="deals" />
                  ))}
                </Shelf>
              </PageSection>
            ) : null}
            {products.length || isLoading || pages.isLoading ? (
              <View style={{ paddingHorizontal: pad }}>
                <SectionHeader {...named("products", "Price cuts")} />
              </View>
            ) : null}
          </>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({ screen: { flex: 1 } });
