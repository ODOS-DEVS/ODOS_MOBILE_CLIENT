import AssistantEntryButton from "@/components/assistant/AssistantEntryButton";
import ServiceCard from "@/components/cards/ServiceCard";
import { PageSection } from "@/components/catalog/PageSection";
import { PAGE_TABS, PageTabs, PHOTO_HEADER, PhotoHeader, type PageTab } from "@/components/catalog/PhotoHeader";
import { ProductList } from "@/components/catalog/ProductList";
import { ProductShelf } from "@/components/home/ProductForms";
import { ProductPromises } from "@/components/product/ProductSeller";
import { ReportLink } from "@/components/safety";
import { StoreAbout } from "@/components/store/StoreAbout";
import { reviewedProducts, StoreReviews } from "@/components/store/StoreReviews";
import { StoreShelves, type StoreShelf } from "@/components/store/StoreShelves";
import { coverHeight, StoreTop, StoreWaiting, type StoreSide } from "@/components/store/StorefrontExperience";
import StoreVouchersStrip from "@/components/store/StoreVouchersStrip";
import { Button, discountPercent, EmptyState, ErrorState, IconButton, ScreenHeader, SectionHeader } from "@/components/ui";
import { useProfile } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import type { CatalogProductItem } from "@/hooks/useCatalog";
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
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Animated, StyleSheet, useWindowDimensions, View, type FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const back = () => goBackOr(router, { fallback: "/(root)/screens/stores/stores" });

const isReduced = (product: { price?: number; oldPrice?: number }) => Boolean(discountPercent(product.price ?? 0, product.oldPrice));

function browse(store: StoreItem, more: { sectionId?: string } = {}) {
  router.push({ pathname: "/(root)/screens/stores/[id]/products", params: { id: store.id, title: store.title, ...more } });
}

/** The two shelves every shop can have, next to the ones it arranged itself. */
const ALL = "all";
const SALE = "sale";

/** A shop's own page: its cover and name, then its products, its services or what it says about itself. */
export default function StoreScreen() {
  const params = useLocalSearchParams<{ id: string; title?: string; image?: string; imageBanner?: string }>();
  const { colors } = useTheme();
  const { width, horizontalPadding: pad, responsiveColumns: columns } = useResponsive();
  const { requireAuth } = useRequireAuth();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [picked, setPicked] = useState<StoreSide>("shop");
  const [shelf, setShelf] = useState(ALL);
  const { height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const [scrollY] = useState(() => new Animated.Value(0));
  const list = useRef<FlatList<CatalogProductItem>>(null);
  const tabsAt = useRef(Infinity);
  const [pinned, setPinned] = useState(false);
  const covered = top + PHOTO_HEADER;

  useEffect(() => {
    const id = scrollY.addListener(({ value }) => setPinned(value >= tabsAt.current - covered));
    return () => scrollY.removeListener(id);
  }, [covered, scrollY]);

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

  // What is reduced can be on any page, so that shelf asks for the rest.
  const { hasMore, isLoadingMore, loadMore, moreProblem } = pages;
  useEffect(() => {
    if (shelf === SALE && hasMore && !isLoadingMore && !moreProblem) void loadMore();
  }, [hasMore, isLoadingMore, loadMore, moreProblem, shelf]);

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
  if (!store) return <StoreWaiting inset={pad} width={width} onBack={back} />;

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

  const reviewed = reviewedProducts(pages.products);
  const sides: PageTab<StoreSide>[] = [
    ...(layout.showProducts ? [{ key: "shop" as const, label: "Products" }] : []),
    ...(services.items.length || layout.servicesOnly ? [{ key: "services" as const, label: "Services" }] : []),
    ...(reviewed.length ? [{ key: "reviews" as const, label: "Reviews" }] : []),
    { key: "about" as const, label: "About" },
  ];
  const side = sides.some(({ key }) => key === picked) ? picked : sides[0].key;
  const shopping = side === "shop";
  const tile = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);

  /** Opens a part of the page and brings its start under the tabs, when they have been passed. */
  const go = (next: StoreSide, bring = pinned) => {
    setPicked(next);
    if (bring) list.current?.scrollToOffset({ offset: Math.max(0, tabsAt.current - covered), animated: !pinned });
  };

  const section = sections.find(({ id }) => id === shelf);
  const shown = shelf === SALE ? reduced : (section?.products ?? pages.products);
  // Each shelf shows a photo no other one does, as far as there are enough.
  const taken = new Set(sections.map(({ coverUrl }) => coverUrl));
  const photoOf = (products: CatalogProductItem[]) => {
    const pick = products.find(({ imageUrl }) => !taken.has(imageUrl)) ?? products[0];
    taken.add(pick?.imageUrl);
    return pick?.image;
  };
  const shelves: StoreShelf[] = [
    { key: ALL, label: "All", photo: photoOf(pages.products) },
    ...(reduced.length > 1 && reduced.length < pages.products.length ? [{ key: SALE, label: "On sale", photo: photoOf(reduced) }] : []),
    ...sections.map(({ id, title, coverUrl, products }) => ({ key: id, label: title, photo: coverUrl ? { uri: coverUrl } : photoOf(products) })),
  ];
  const whole = !section && shelf !== SALE;
  const loved = reviewed.filter(({ rating }) => (rating ?? 0) >= 4);
  const count = `${shown.length}${!section && hasMore ? "+" : ""}`;
  const offer =
    layout.servicesOnly
      ? { count: String(services.total), label: services.total === 1 ? "Service" : "Services", side: "services" as const }
      : waiting
        ? null
        : { count: `${pages.products.length}${hasMore ? "+" : ""}`, label: pages.products.length === 1 ? "Product" : "Products", side: "shop" as const };
  // Enough height for the tabs to stay where they are when a part is short.
  const part = { minHeight: height - covered - PAGE_TABS, paddingHorizontal: pad };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <PhotoHeader
        title={store.title}
        scrollY={scrollY}
        solidAt={coverHeight(width, top) - covered}
        onBack={back}
        actions={
          <>
            {layout.showProducts && loaded ? (
              <IconButton icon="search" variant="overlay" size={38} iconSize={18} label={`Search ${store.title}`} onPress={() => browse(store)} />
            ) : null}
            <IconButton
              icon="share"
              variant="overlay"
              size={38}
              iconSize={18}
              label="Share this shop"
              onPress={() => void shareStore({ id: store.id, slug: store.slug, name: store.title, category: store.category, city: store.city }).catch(() => undefined)}
            />
          </>
        }
      >
        {pinned && loaded && sides.length > 1 ? <PageTabs tabs={sides} at={side} onPick={go} /> : null}
      </PhotoHeader>
      <ProductList
        listRef={list}
        scrollY={scrollY}
        products={shopping ? shown : []}
        isLoading={waiting && shopping}
        problem={shopping ? pages.problem : null}
        onRetry={pages.retry}
        isLoadingMore={pages.isLoadingMore}
        moreProblem={pages.moreProblem}
        onMore={shopping && whole ? () => void pages.loadMore() : undefined}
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
              offer={offer}
              hasReviews={reviewed.length > 0}
              deliveryToYou={deliveryToYou}
              inset={pad}
              width={width}
              onChat={chat}
              onGo={(next) => go(next, true)}
            />
            {loaded && sides.length > 1 ? (
              <View
                style={styles.tabs}
                onLayout={(event) => {
                  tabsAt.current = event.nativeEvent.layout.y;
                }}
              >
                <PageTabs tabs={sides} at={side} onPick={go} />
              </View>
            ) : null}
            {loaded ? (
              <View style={styles.block}>
                {shopping ? (
                  <>
                    <StoreVouchersStrip storeId={store.id} inset={pad} />
                    {shelves.length > 2 ? <StoreShelves shelves={shelves} at={whole ? ALL : shelf} onPick={setShelf} inset={pad} /> : null}
                    {whole && loved.length > 2 && pages.products.length > 8 ? (
                      <PageSection title="Top rated" inset={pad}>
                        <ProductShelf products={loved.slice(0, 10)} inset={pad} sourceScreen="store_top_rated" hideSeller viewOnly={store.isOnVacation} />
                      </PageSection>
                    ) : null}
                    {shown.length ? (
                      <View style={{ paddingHorizontal: pad }}>
                        <SectionHeader
                          title={section?.title ?? (whole ? "All products" : "On sale")}
                          description={[section?.description, `${count} ${count === "1" ? "product" : "products"}`].filter(Boolean).join(". ")}
                          actionLabel={shown.length > 4 ? "Filter" : undefined}
                          onAction={shown.length > 4 ? () => browse(store, { sectionId: section?.id }) : undefined}
                        />
                      </View>
                    ) : null}
                  </>
                ) : side === "services" ? (
                  <View style={[styles.services, part]}>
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
                ) : side === "reviews" ? (
                  <View style={part}>
                    <StoreReviews products={reviewed} />
                  </View>
                ) : (
                  <View style={[styles.about, part]}>
                    <StoreAbout
                      store={store}
                      delivery={
                        layout.servicesOnly ? null : (
                          <ProductPromises amount={deliveryToYou} badge={store.deliveryBadge} place={selectedAddress?.city} paused={Boolean(store.isOnVacation)} />
                        )
                      }
                    />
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
  tabs: { marginTop: 10 },
  block: { marginTop: 18 },
  services: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: 20, alignContent: "flex-start" },
  more: { width: "100%" },
  empty: { flex: 1 },
  about: { gap: 20 },
});
