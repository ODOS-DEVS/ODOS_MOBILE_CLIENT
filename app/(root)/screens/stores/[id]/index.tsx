import AssistantEntryButton from "@/components/assistant/AssistantEntryButton";
import ServiceCard from "@/components/cards/ServiceCard";
import { PageSection } from "@/components/catalog/PageSection";
import { ProductList } from "@/components/catalog/ProductList";
import { ProductShelf } from "@/components/home/ProductForms";
import { Shelf } from "@/components/home/HomeSection";
import { StoreProfileSkeleton } from "@/components/loaders/CommerceSkeletons";
import { ReportLink } from "@/components/safety";
import { StoreAbout, StoreFacts } from "@/components/store/StoreFacts";
import { StoreBar, STOREFRONT_COVER_HEIGHT, StoreTop } from "@/components/store/StorefrontExperience";
import StoreVouchersStrip from "@/components/store/StoreVouchersStrip";
import { Button, Chip, ChipRow, discountPercent, ErrorState, ScreenHeader, SectionHeader } from "@/components/ui";
import { useAnimatedValue } from "@/components/ui/motion";
import { useTheme } from "@/context/ThemeContext";
import { useStore, type StoreItem } from "@/hooks/useCommerce";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useStoreSections } from "@/hooks/useStoreSections";
import { useStoreServices } from "@/hooks/useStoreServices";
import { useResponsive } from "@/styles/responsive";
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

/** A shop's own page: who it is, its offers, the shelves it arranged, then everything it sells. */
export default function StoreScreen() {
  const params = useLocalSearchParams<{ id: string; title?: string; image?: string; imageBanner?: string }>();
  const { colors } = useTheme();
  const { width, horizontalPadding: pad } = useResponsive();
  const { requireAuth } = useRequireAuth();
  const scrollY = useAnimatedValue(0);
  const [isRefreshing, setIsRefreshing] = useState(false);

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
  if (!store) return <StoreProfileSkeleton />;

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

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ProductList
        products={layout.showProducts ? pages.products : []}
        isLoading={waiting && layout.showProducts}
        problem={layout.showProducts ? pages.problem : null}
        onRetry={pages.retry}
        isLoadingMore={pages.isLoadingMore}
        moreProblem={pages.moreProblem}
        onMore={() => void pages.loadMore()}
        isRefreshing={isRefreshing}
        onRefresh={() => void pull()}
        onScroll={onScroll}
        scrollEventThrottle={16}
        sourceScreen="store"
        hideSeller
        viewOnly={store.isOnVacation}
        empty={
          layout.servicesOnly
            ? {
                icon: "briefcase",
                title: services.total ? "This business takes bookings" : "Nothing to book yet",
                message: services.total ? "Choose a service above to see times and prices." : "This business hasn’t listed any services yet.",
                compact: true,
              }
            : store.isOnVacation
              ? {
                  icon: "package",
                  title: "Nothing to buy right now",
                  message: "This store’s products come back when it is taking orders again.",
                  action: { label: "Browse other stores", onPress: () => router.push("/(root)/screens/stores/stores") },
                  compact: true,
                }
              : { icon: "package", title: "No products yet", message: "This store hasn’t listed any products yet.", compact: true }
        }
        header={
          <View style={styles.header}>
            <StoreTop store={store} scrollY={scrollY} inset={pad} width={width} onChat={chat} />
            {loaded ? (
              <>
                <View style={[styles.block, { paddingHorizontal: pad }]}>
                  <StoreFacts store={store} servicesOnly={layout.servicesOnly} />
                </View>
                <StoreVouchersStrip storeId={store.id} inset={pad} />
                {services.items.length ? (
                  <PageSection
                    title="Services"
                    description="Book this business for work. ODOS holds the payment until the job is done."
                    inset={pad}
                    actionLabel="See all"
                    onAction={() => router.push({ pathname: "/(root)/screens/services/provider/[storeId]" as never, params: { storeId: store.id } } as never)}
                  >
                    <Shelf inset={pad} gap={14}>
                      {services.items.map((service) => (
                        <ServiceCard key={service.id} service={service} width={236} />
                      ))}
                    </Shelf>
                  </PageSection>
                ) : null}
                {reduced.length > 1 && reduced.length < pages.products.length ? (
                  <PageSection title="Reduced now" inset={pad}>
                    <ProductShelf products={reduced.slice(0, 10)} inset={pad} sourceScreen="store_reduced" hideSeller viewOnly={store.isOnVacation} />
                  </PageSection>
                ) : null}
                {sections.length > 2 ? (
                  <ChipRow inset={pad} style={styles.shelves}>
                    {sections.map((section) => (
                      <Chip key={section.id} label={section.title} onPress={() => browse(store, { sectionId: section.id })} />
                    ))}
                  </ChipRow>
                ) : null}
                {sections.map((section) => (
                  <PageSection
                    key={section.id}
                    title={section.title}
                    description={section.description}
                    inset={pad}
                    actionLabel="See all"
                    onAction={() => browse(store, { sectionId: section.id })}
                  >
                    <ProductShelf products={section.products.slice(0, 10)} inset={pad} sourceScreen="store_section" hideSeller viewOnly={store.isOnVacation} />
                  </PageSection>
                ))}
                {layout.showProducts ? (
                  <View style={{ paddingHorizontal: pad }}>
                    <SectionHeader
                      title={sections.length ? "Everything in this store" : "Products"}
                      actionLabel={pages.products.length > 4 ? "Search and filter" : undefined}
                      onAction={pages.products.length > 4 ? () => browse(store) : undefined}
                    />
                  </View>
                ) : null}
              </>
            ) : null}
          </View>
        }
        footer={
          loaded ? (
            <View style={[styles.footer, { paddingHorizontal: pad }]}>
              {pages.products.length > 20 && pages.hasMore ? (
                <Button label="Search this store" icon="search" variant="outline" onPress={() => browse(store)} />
              ) : null}
              <StoreAbout store={store} />
              <AssistantEntryButton
                screen="store"
                label="Ask about this store"
                compact
                context={{ type: "store", store_id: store.id, store_name: store.title, category: store.category ?? null }}
              />
              <ReportLink target="store" targetId={store.id} />
            </View>
          ) : null
        }
      />
      <StoreBar
        title={store.title}
        scrollY={scrollY}
        solidAt={STOREFRONT_COVER_HEIGHT - 20}
        onBack={back}
        onShare={() => void shareStore({ id: store.id, slug: store.slug, name: store.title, category: store.category, city: store.city }).catch(() => undefined)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { paddingBottom: 4 },
  block: { marginTop: 24, marginBottom: 32 },
  shelves: { marginBottom: 32 },
  footer: { gap: 28, marginTop: 28 },
});
