import AssistantEntryButton from "@/components/assistant/AssistantEntryButton";
import ServiceCard from "@/components/cards/ServiceCard";
import { PageSection } from "@/components/catalog/PageSection";
import { ProductList } from "@/components/catalog/ProductList";
import { ProductShelf } from "@/components/home/ProductForms";
import { ReportLink } from "@/components/safety";
import { StoreAbout, StoreFacts } from "@/components/store/StoreFacts";
import { StoreBar, StoreTop, StoreWaiting } from "@/components/store/StorefrontExperience";
import StoreVouchersStrip from "@/components/store/StoreVouchersStrip";
import { Button, Chip, ChipRow, discountPercent, EmptyState, ErrorState, ScreenHeader, SectionHeader, Segmented } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { clothFor } from "@/constants/theme";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useStore, type StoreItem } from "@/hooks/useCommerce";
import { useDeliveryPriceFrom } from "@/hooks/useDeliveryQuote";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useStoreSections } from "@/hooks/useStoreSections";
import { useStoreServices } from "@/hooks/useStoreServices";
import { useResponsive } from "@/styles/responsive";
import { pinOf } from "@/utils/delivery";
import { resolveApiMediaUrl } from "@/utils/media";
import { goBackOr } from "@/utils/navigation";
import { shareStore } from "@/utils/shareStore";
import { storefrontLayout } from "@/utils/storefrontLayout";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { Animated, StyleSheet, View } from "react-native";

const back = () => goBackOr(router, { fallback: "/(root)/screens/stores/stores" });

const isReduced = (product: { price?: number; oldPrice?: number }) => Boolean(discountPercent(product.price ?? 0, product.oldPrice));

function browse(store: StoreItem, more: { sectionId?: string } = {}) {
  router.push({ pathname: "/(root)/screens/stores/[id]/products", params: { id: store.id, title: store.title, ...more } });
}

type Side = "shop" | "services" | "about";

/** A shop's own page: its front, what to know before buying, then its shelves, its services or its story. */
export default function StoreScreen() {
  const params = useLocalSearchParams<{ id: string; title?: string; image?: string; imageBanner?: string }>();
  const { colors } = useTheme();
  const { width, horizontalPadding: pad } = useResponsive();
  const { requireAuth } = useRequireAuth();
  const scrollY = useAnimatedValue(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [picked, setPicked] = useState<Side>("shop");

  // What the card already knew, so the cover and name are there while the rest loads.
  const known = useMemo<StoreItem | null>(() => {
    if (!params.title) return null;
    const image = resolveApiMediaUrl(params.image);
    const banner = resolveApiMediaUrl(params.imageBanner);
    return {
      id: params.id,
      slug: params.id,
      title: params.title,
      image: image ? { uri: image } : null,
      imageBanner: banner ? { uri: banner } : null,
    };
  }, [params.id, params.image, params.imageBanner, params.title]);

  const { store, isLoading, problem, refresh } = useStore({ storeId: params.id, fallback: known });
  // A link can name the shop by its address; its products only answer to its id.
  const loaded = Boolean(store && !isLoading);
  const storeId = loaded ? store!.id : undefined;
  const pages = useInfiniteCatalogProducts({ storeId, enabled: Boolean(storeId) });
  const { sections, refresh: refreshSections } = useStoreSections(storeId, pages.products);
  const services = useStoreServices(store?.offersServices ? storeId : undefined);

  const { selectedAddress } = useProfile();
  const deliveryToYou = useDeliveryPriceFrom(storeId, pinOf(selectedAddress));

  const onScroll = useMemo(() => Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true }), [scrollY]);

  const pull = useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([refresh(), refreshSections(), pages.refresh()]);
    setIsRefreshing(false);
  }, [pages, refresh, refreshSections]);

  if (problem) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title={params.title} onBack={back} />
        <ErrorState title="We couldn’t load this store" error={problem} onRetry={() => void refresh()} />
      </View>
    );
  }
  if (!store) return <StoreWaiting inset={pad} />;

  const waiting = !loaded || pages.isLoading;
  const layout = storefrontLayout({
    offerings: store.offerings ?? ["products"],
    productCount: pages.products.length,
    serviceCount: services.total,
    productsPending: waiting,
  });
  const reduced = pages.products.filter(isReduced);

  const chat = () => {
    if (!requireAuth({ title: "Log in to chat", message: `Messages with ${store.title} are kept in your account.` })) return;
    router.push({
      pathname: "/(root)/screens/productDetails/chat/[vendorId]",
      params: { vendorId: store.id, vendorName: store.title },
    });
  };

  const cloth = clothFor(store.id);
  const sides = [
    ...(layout.showProducts ? [{ value: "shop" as const, label: "Shop" }] : []),
    ...(services.items.length || layout.servicesOnly ? [{ value: "services" as const, label: "Services" }] : []),
    { value: "about" as const, label: "About" },
  ];
  const side = sides.some(({ value }) => value === picked) ? picked : sides[0].value;
  const shopping = side === "shop";

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StoreBar
        title={store.title}
        cloth={cloth}
        scrollY={scrollY}
        onBack={back}
        onSearch={layout.showProducts && loaded ? () => browse(store) : undefined}
        onShare={() => void shareStore({ id: store.id, slug: store.slug, name: store.title, category: store.category, city: store.city }).catch(() => undefined)}
      />
      <ProductList
        products={shopping ? pages.products : []}
        isLoading={waiting && shopping}
        problem={shopping ? pages.problem : null}
        onRetry={pages.retry}
        isLoadingMore={pages.isLoadingMore}
        moreProblem={pages.moreProblem}
        onMore={shopping ? () => void pages.loadMore() : undefined}
        isRefreshing={isRefreshing}
        onRefresh={() => void pull()}
        onScroll={onScroll}
        scrollEventThrottle={16}
        sourceScreen="store"
        hideSeller
        viewOnly={store.isOnVacation}
        empty={
          !shopping
            ? null
            : store.isOnVacation
              ? {
                  icon: "package",
                  title: "Nothing to buy right now",
                  message: "This store’s products come back when it is taking orders again.",
                  action: { label: "Browse other stores", onPress: () => router.push("/(root)/screens/stores/stores") },
                  compact: true,
                }
              : { icon: "package", title: "Nothing on the shelves yet", message: "Save this shop and look again soon.", compact: true }
        }
        header={
          <View style={styles.header}>
            <StoreTop store={store} cloth={cloth} inset={pad} width={width} onChat={chat} />
            {loaded ? (
              <>
                <View style={[styles.block, { paddingHorizontal: pad }]}>
                  <StoreFacts store={store} servicesOnly={layout.servicesOnly} deliveryToYou={store.isOnVacation ? null : deliveryToYou} />
                  {sides.length > 1 ? <Segmented options={sides} value={side} onChange={setPicked} /> : null}
                </View>
                {shopping ? (
                  <>
                    <StoreVouchersStrip storeId={store.id} inset={pad} />
                    {sections.length > 1 ? (
                      <ChipRow inset={pad} style={styles.shelves}>
                        {sections.map((section) => (
                          <Chip key={section.id} label={section.title} onPress={() => browse(store, { sectionId: section.id })} />
                        ))}
                      </ChipRow>
                    ) : null}
                    {reduced.length > 1 && reduced.length < pages.products.length ? (
                      <PageSection title="Reduced now" inset={pad}>
                        <ProductShelf products={reduced.slice(0, 10)} inset={pad} sourceScreen="store_reduced" hideSeller viewOnly={store.isOnVacation} />
                      </PageSection>
                    ) : null}
                    {sections.map((section) => (
                      <PageSection
                        key={section.id}
                        title={section.title}
                        description={section.description}
                        inset={pad}
                        onAction={() => browse(store, { sectionId: section.id })}
                      >
                        <ProductShelf products={section.products.slice(0, 10)} inset={pad} sourceScreen="store_section" hideSeller viewOnly={store.isOnVacation} />
                      </PageSection>
                    ))}
                    <View style={{ paddingHorizontal: pad }}>
                      <SectionHeader
                        title={sections.length ? "Everything in the shop" : "On the shelves"}
                        actionLabel={pages.products.length > 4 ? "Filter" : undefined}
                        onAction={pages.products.length > 4 ? () => browse(store) : undefined}
                      />
                    </View>
                  </>
                ) : side === "services" ? (
                  <View style={[styles.services, { paddingHorizontal: pad }]}>
                    {services.items.map((service) => (
                      <ServiceCard key={service.id} service={service} width={width - pad * 2} />
                    ))}
                    {services.items.length ? (
                      <Button
                        label="More about their work"
                        variant="outline"
                        full
                        onPress={() => router.push({ pathname: "/(root)/screens/services/provider/[storeId]" as never, params: { storeId: store.id } } as never)}
                      />
                    ) : (
                      <EmptyState icon="briefcase" title="Nothing to book yet" message="This business hasn’t listed any services." compact />
                    )}
                  </View>
                ) : (
                  <View style={[styles.about, { paddingHorizontal: pad }]}>
                    <StoreAbout store={store} />
                    <AssistantEntryButton
                      screen="store"
                      label="Ask about this store"
                      compact
                      context={{ type: "store", store_id: store.id, store_name: store.title, category: store.category ?? null }}
                    />
                    <ReportLink target="store" targetId={store.id} />
                  </View>
                )}
              </>
            ) : null}
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingBottom: 4 },
  block: { gap: 20, marginTop: 20, marginBottom: 28 },
  shelves: { marginBottom: 28 },
  services: { gap: 20 },
  about: { gap: 28 },
});
