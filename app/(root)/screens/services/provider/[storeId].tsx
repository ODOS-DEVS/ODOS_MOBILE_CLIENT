import ServiceCard, { ServiceCardSkeleton } from "@/components/cards/ServiceCard";
import { Team } from "@/components/services/MeetProvider";
import { ProofNumbers } from "@/components/services/ServiceHero";
import { ProviderAway } from "@/components/services/ProviderAway";
import { WorkGallery } from "@/components/services/WorkGallery";
import { useBottomChrome } from "@/components/product/useBottomChrome";
import { BottomBar, Button, EmptyState, ErrorState, Icon, IconButton, Media, SectionHeader, ScreenHeader, Skeleton, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useStore } from "@/hooks/useCommerce";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useService, useServiceCategories, useServiceList } from "@/hooks/useServices";
import { PRODUCT_CARD_GAP_X, PRODUCT_CARD_GAP_Y, useResponsive } from "@/styles/responsive";
import { buildGalleryItems } from "@/utils/workGallery";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A business by the work it does. Its shelf stays on the shop's own page. */
export default function ProviderScreen() {
  const { storeId = "" } = useLocalSearchParams<{ storeId: string }>();
  const { colors } = useTheme();
  const { width, horizontalPadding, responsiveColumns: columns } = useResponsive();
  const cardWidth = Math.floor((Math.min(width, 720) - horizontalPadding * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);
  const { top } = useSafeAreaInsets();
  const { requireAuth } = useRequireAuth();
  const { store } = useStore({ storeId });
  const { services, problem, refresh, isLoading } = useServiceList(storeId);
  // Who they are, and their past work, come with any one of their listings.
  const { service } = useService(services[0]?.id ?? "");
  const { categories } = useServiceCategories();
  const [seen, setSeen] = useState(false);
  const [barHeight, setBarHeight] = useState(0);
  useBottomChrome(services.length ? barHeight : 0);

  const provider = service?.provider ?? null;
  const name = provider?.name ?? services[0]?.providerName ?? store?.title ?? "";
  const verified = (provider?.verification ?? services[0]?.providerVerification) === "verified";
  const trades = [...new Set(services.map((item) => categories.find((category) => category.id === item.categoryId)?.title).filter(Boolean))] as string[];
  const gallery = useMemo(
    () =>
      buildGalleryItems(
        service?.projects ?? [],
        [...(service?.portfolio ?? []), ...services.flatMap((item) => (item.imageUrl ? [{ url: item.imageUrl, caption: item.title }] : []))],
        name,
      ),
    [name, service, services],
  );
  const wide = { width: "100%", maxWidth: 720, alignSelf: "center", paddingHorizontal: horizontalPadding } as const;
  const openShop = () => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: storeId } });
  const sellsProducts = Boolean(store?.offerings?.includes("products"));
  const message = () => {
    if (!requireAuth({ title: "Log in to message them", message: "Your conversations stay in your ODOS account." })) return;
    router.push({ pathname: "/(root)/screens/productDetails/chat/[vendorId]", params: { vendorId: storeId, vendorName: name, serviceId: services[0]?.id ?? "" } });
  };

  let body: React.ReactNode;
  if (problem && !services.length) body = <ErrorState error={problem} title="We couldn’t load this business" onRetry={() => void refresh()} />;
  else if (isLoading) {
    body = (
      <View accessibilityLabel="Loading" style={[wide, styles.loading]}>
        <Skeleton height={56} width={56} round={28} />
        <Skeleton height={22} width="60%" />
        <View style={styles.grid}>
          <ServiceCardSkeleton width={cardWidth} />
          <ServiceCardSkeleton width={cardWidth} />
        </View>
      </View>
    );
  } else if (!services.length) {
    body = (
      <EmptyState
        icon="wrench"
        title="Nothing listed yet"
        message={sellsProducts ? "This business is setting up its services. Their shop is open in the meantime." : "This provider hasn’t published a service yet."}
        action={sellsProducts ? { label: "Visit the shop", onPress: openShop } : { label: "Browse other providers", onPress: () => router.replace("/(root)/screens/services") }}
      />
    );
  } else {
    const cover = provider?.coverUrl;
    body = (
      <ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(event) => {
          if (!seen && event.nativeEvent.contentOffset.y > 120) setSeen(true);
        }}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {cover ? <Media source={cover} name={name} width={width} style={{ height: 130 + top }} /> : <View style={{ height: top + 52 }} />}
        <View style={wide}>
          <View style={styles.head}>
            <Media source={provider?.logoUrl ?? store?.imageUrl} name={name} width={56} style={styles.logo} />
            <View style={styles.fill}>
              <View style={styles.name}>
                <Txt variant="heading" numberOfLines={2} style={styles.shrink}>
                  {name}
                </Txt>
                {verified ? <Icon name="badge-check" size={18} color={colors.accentInk} /> : null}
              </View>
              <Txt variant="small" color="muted">
                {[verified ? "Checked by ODOS" : null, provider?.city].filter(Boolean).join(", ")}
              </Txt>
              <ProofNumbers provider={provider} rating={null} reviews={0} />
            </View>
          </View>
          {store?.isOnVacation ? (
            <View style={styles.proof}>
              <ProviderAway name={name} message={store.vacationMessage?.trim() || null} />
            </View>
          ) : null}
          {provider?.bio || provider?.headline ? <Txt style={styles.proof}>{provider.bio ?? provider.headline}</Txt> : null}
          {trades.length ? (
            <Txt variant="small" color="muted" style={styles.trades}>
              {trades.join(", ")}
            </Txt>
          ) : null}

          <View style={styles.section}>
            <SectionHeader title="Services" />
            <View style={styles.grid}>
              {services.map((item) => (
                <ServiceCard key={item.id} service={item} width={cardWidth} />
              ))}
            </View>
          </View>
        </View>

        {gallery.length ? (
          <View style={styles.gallery}>
            <WorkGallery items={gallery} providerName={name} inset={horizontalPadding} seen={seen} />
          </View>
        ) : null}

        <View style={[wide, styles.rest]}>
          {provider?.credentials.length ? (
            <View>
              <SectionHeader title="Qualifications" />
              {provider.credentials.map((item) => (
                <View key={item} style={styles.credential}>
                  <Icon name="award" size={16} color={colors.muted} />
                  <Txt variant="small" style={styles.fill}>
                    {item}
                  </Txt>
                </View>
              ))}
            </View>
          ) : null}
          {provider?.serviceAreas.length ? (
            <View>
              <SectionHeader title="Covers" style={styles.tight} />
              <Txt color="muted">{provider.serviceAreas.join(", ")}</Txt>
            </View>
          ) : null}
          <Team storeId={storeId} />
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      {services.length && !isLoading ? (
        <>
          <View style={[styles.back, { top: top + 6 }]}>
            <IconButton icon="arrow-left" variant="overlay" size={38} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(root)/screens/services"))} />
          </View>
          {body}
          <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
            <BottomBar>
              {sellsProducts ? <Button label="Their shop" icon="store" variant="outline" onPress={openShop} /> : null}
              <Button label="Message" icon="message-circle" onPress={message} style={styles.fill} />
            </BottomBar>
          </View>
        </>
      ) : (
        <>
          <ScreenHeader />
          {body}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  loading: { gap: 14, paddingTop: 12 },
  back: { position: "absolute", left: 16, zIndex: 2 },
  head: { flexDirection: "row", alignItems: "center", gap: 12, paddingTop: 14 },
  logo: { width: 56, height: 56, borderRadius: 28 },
  name: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1 },
  proof: { marginTop: 14 },
  trades: { marginTop: 8 },
  section: { marginTop: 26 },
  grid: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: PRODUCT_CARD_GAP_Y },
  gallery: { marginTop: 26, width: "100%", maxWidth: 720, alignSelf: "center" },
  rest: { marginTop: 26, gap: 26 },
  credential: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 5 },
  tight: { marginBottom: 6 },
});
