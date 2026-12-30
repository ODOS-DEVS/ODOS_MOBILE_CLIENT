import ServiceCard, { ServiceCardSkeleton } from "@/components/cards/ServiceCard";
import { Team } from "@/components/services/MeetProvider";
import { ProofNumbers } from "@/components/services/ServiceHero";
import { ProviderAway } from "@/components/services/ProviderAway";
import { WorkGallery } from "@/components/services/WorkGallery";
import { useBottomChrome } from "@/components/product/useBottomChrome";
import { BottomBar, Button, EmptyState, ErrorState, Icon, IconButton, Media, SectionHeader, ScreenHeader, Skeleton, Txt } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useStore } from "@/hooks/useCommerce";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useService, useServiceCategories, useServiceList } from "@/hooks/useServices";
import { useResponsive } from "@/styles/responsive";
import { buildGalleryItems } from "@/utils/workGallery";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useState } from "react";
import { ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A business by the work it does. Its shelf stays on the shop's own page. */
export default function ProviderScreen() {
  const { storeId = "" } = useLocalSearchParams<{ storeId: string }>();
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { width } = useWindowDimensions();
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
        <Skeleton height={96} width={96} round={48} />
        <Skeleton height={36} width="70%" />
        <ServiceCardSkeleton />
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
    const tone = clothFor(name);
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
        <View style={[styles.cover, { height: 150 + top, backgroundColor: tone.fill }]}>
          {cover ? <Media source={cover} name={name} width={width} style={StyleSheet.absoluteFill} /> : <View style={[styles.ball, { backgroundColor: tone.soft }]} />}
        </View>
        <View style={wide}>
          <Media source={provider?.logoUrl ?? store?.imageUrl} name={name} width={96} style={[styles.logo, { borderColor: colors.background }]} />
          <View style={styles.name}>
            <Txt variant="title" style={styles.shrink}>
              {name}
            </Txt>
            {verified ? <Icon name="badge-check" size={24} strokeWidth={2.2} color={colors.success} /> : null}
          </View>
          <Txt color="muted">{[verified ? "Checked by ODOS" : null, provider?.city].filter(Boolean).join(", ")}</Txt>
          <View style={styles.proof}>
            <ProofNumbers provider={provider} rating={null} reviews={0} />
          </View>
          {store?.isOnVacation ? (
            <View style={styles.proof}>
              <ProviderAway name={name} message={store.vacationMessage?.trim() || null} />
            </View>
          ) : null}
          {provider?.bio || provider?.headline ? <Txt style={styles.proof}>{provider.bio ?? provider.headline}</Txt> : null}
          {trades.length ? (
            <Txt variant="label" color="muted" style={styles.trades}>
              {trades.join(", ")}
            </Txt>
          ) : null}

          <View style={styles.section}>
            <SectionHeader title="What they offer" />
            <View style={[styles.grid, width >= 600 ? styles.two : null]}>
              {services.map((item) => (
                <View key={item.id} style={width >= 600 ? styles.half : undefined}>
                  <ServiceCard service={item} />
                </View>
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
                  <Icon name="award" size={18} color={colors.muted} />
                  <Txt variant="label" weight="regular" style={styles.fill}>
                    {item}
                  </Txt>
                </View>
              ))}
            </View>
          ) : null}
          {provider?.serviceAreas.length ? (
            <View>
              <SectionHeader title="Covers" style={styles.tight} />
              <Txt>{provider.serviceAreas.join(", ")}</Txt>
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
            <IconButton icon="arrow-left" variant="overlay" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(root)/screens/services"))} />
          </View>
          {body}
          <View onLayout={(event) => setBarHeight(event.nativeEvent.layout.height)}>
            <BottomBar>
              {sellsProducts ? <Button size="lg" label="Their shop" icon="store" variant="outline" onPress={openShop} /> : null}
              <Button size="lg" label="Message" icon="message-circle" onPress={message} style={styles.fill} />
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
  loading: { gap: 28, paddingTop: 12 },
  back: { position: "absolute", left: 16, zIndex: 2 },
  cover: { overflow: "hidden" },
  ball: { position: "absolute", right: -40, top: -50, width: 220, height: 220, borderRadius: 110 },
  logo: { width: 104, height: 104, borderRadius: 52, borderWidth: 5, marginTop: -56, marginLeft: -5 },
  name: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 },
  shrink: { flexShrink: 1 },
  proof: { marginTop: 18 },
  trades: { marginTop: 10 },
  section: { marginTop: 36 },
  grid: { gap: 28 },
  two: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  half: { width: "48.5%" },
  gallery: { marginTop: 40, width: "100%", maxWidth: 720, alignSelf: "center" },
  rest: { marginTop: 40, gap: 36 },
  credential: { flexDirection: "row", gap: 10, paddingVertical: 6 },
  tight: { marginBottom: 6 },
});
