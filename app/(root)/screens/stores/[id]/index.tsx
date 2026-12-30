import AssistantEntryButton from "@/components/assistant/AssistantEntryButton";
import ServiceCard from "@/components/cards/ServiceCard";
import { PageSection } from "@/components/catalog/PageSection";
import { ProductList } from "@/components/catalog/ProductList";
import { ProductShelf } from "@/components/home/ProductForms";
import { ReportLink } from "@/components/safety";
import { StoreAbout } from "@/components/store/StoreAbout";
import { StoreBar, StoreTop, StoreWaiting } from "@/components/store/StorefrontExperience";
import StoreVouchersStrip from "@/components/store/StoreVouchersStrip";
import { Button, Chip, ChipRow, discountPercent, EmptyState, ErrorState, ScreenHeader, SectionHeader, Segmented } from "@/components/ui";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useStore, type StoreItem } from "@/hooks/useCommerce";
import { useDeliveryPriceFrom } from "@/hooks/useDeliveryQuote";
import { useInfiniteCatalogProducts } from "@/hooks/useInfiniteCatalogProducts";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useStoreSections } from "@/hooks/useStoreSections";
import { useStoreServices } from "@/hooks/useStoreServices";
import { PRODUCT_CARD_GAP_X, useResponsive } from "@/styles/responsive";
import { pinOf } from "@/utils/delivery";
import { resolveApiMediaUrl } from "@/utils/media";
import { goBackOr } from "@/utils/navigation";
import { shareStore } from "@/utils/shareStore";
import { storefrontLayout } from "@/utils/storefrontLayout";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

const back = () => goBackOr(router, { fallback: "/(root)/screens/stores/stores" });

const isReduced = (product: { price?: number; oldPrice?: number }) => Boolean(discountPercent(product.price ?? 0, product.oldPrice));

function browse(store: StoreItem, more: { sectionId?: string } = {}) {
  router.push({ pathname: "/(root)/screens/stores/[id]/products", params: { id: store.id, title: store.title, ...more } });
}

type Side = "shop" | "services" | "about";

/** A shop's own page: its cover and name, then its products, its services or what it says about itself. */
export default function StoreScreen() {
  const params = useLocalSearchParams<{ id: string; title?: string; image?: string; imageBanner?: string }>();
  const { colors } = useTheme();
  const { width, horizontalPadding: pad, responsiveColumns: columns } = useResponsive();
  const { requireAuth } = useRequireAuth();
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

  const pull = useCallback(async () => {
    setIsRefreshing(true);
    await Promise.all([refresh(), refreshSections(), pages.refresh()]);
    setIsRefreshing(false);
  }, [pages, refresh, refreshSections]);

  if (problem) {
    return (
      <View style={[styles.screen, { backgroundColor: colors.background }]}>
        <ScreenHeader title={params.title} onBack={back} />
        <ErrorState title="We couldn’t load this shop" error={problem} onRetry={() => void refresh()} />
      </View>
    );
  }
  if (!store) return <StoreWaiting inset={pad} onBack={back} />;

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

  const sides = [
    ...(layout.showProducts ? [{ value: "shop" as const, label: "Products" }] : []),
    ...(services.items.length || layout.servicesOnly ? [{ value: "services" as const, label: "Services" }] : []),
    { value: "about" as const, label: "About" },
  ];
  const side = sides.some(({ value }) => value === picked) ? picked : sides[0].value;
  const shopping = side === "shop";
  const tile = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <StoreBar
        title={store.title}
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
                  message: "This shop’s products come back when it is taking orders again.",
                  action: { label: "Browse other shops", onPress: () => router.push("/(root)/screens/stores/stores") },
                  compact: true,
                }
              : { icon: "package", title: "No products yet", message: "Save this shop and look again soon.", compact: true }
        }
        header={
          <View style={styles.header}>
            <StoreTop
              store={store}
              loaded={loaded}
              servicesOnly={layout.servicesOnly}
              deliveryToYou={deliveryToYou}
              inset={pad}
              width={width}
              onChat={chat}
            />
            {loaded ? (
              <View style={styles.block}>
                {sides.length > 1 ? <Segmented options={sides} value={side} onChange={setPicked} style={{ marginHorizontal: pad }} /> : null}
                {shopping ? (
                  <View style={styles.products}>
                    {sections.length > 1 ? (
                      <ChipRow inset={pad} style={styles.shelves}>
                        {sections.map((section) => (
                          <Chip key={section.id} label={section.title} onPress={() => browse(store, { sectionId: section.id })} />
                        ))}
                      </ChipRow>
                    ) : null}
                    <StoreVouchersStrip storeId={store.id} inset={pad} />
                    {reduced.length > 1 && reduced.length < pages.products.length ? (
                      <PageSection title="On sale" inset={pad}>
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
                        title={sections.length ? "All products" : "Products"}
                        actionLabel={pages.products.length > 4 ? "Filter" : undefined}
                        onAction={pages.products.length > 4 ? () => browse(store) : undefined}
                      />
                    </View>
                  </View>
                ) : side === "services" ? (
                  <View style={[styles.services, { paddingHorizontal: pad }]}>
                    {services.items.map((service) => (
                      <ServiceCard key={service.id} service={{ ...service, providerName: null }} width={tile} />
                    ))}
                    {services.items.length ? (
                      <Button
                        label="More about their work"
                        variant="outline"
                        style={styles.more}
                        onPress={() => router.push({ pathname: "/(root)/screens/services/provider/[storeId]" as never, params: { storeId: store.id } } as never)}
                      />
                    ) : (
                      <EmptyState icon="briefcase" title="Nothing to book yet" message="This business hasn’t listed any services." compact style={styles.empty} />
                    )}
                  </View>
                ) : (
                  <View style={[styles.about, { paddingHorizontal: pad }]}>
                    <StoreAbout store={store} />
                    <AssistantEntryButton
                      screen="store"
                      label="Ask about this shop"
                      compact
                      context={{ type: "store", store_id: store.id, store_name: store.title, category: store.category ?? null }}
                    />
                    <ReportLink target="store" targetId={store.id} />
                  </View>
                )}
              </View>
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
  block: { marginTop: 18 },
  products: { marginTop: 18 },
  shelves: { marginBottom: 22 },
  services: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: 20, marginTop: 18 },
  more: { width: "100%" },
  empty: { flex: 1 },
  about: { gap: 20, marginTop: 18 },
});
