import ServiceCard, { ServiceCardSkeleton } from "@/components/cards/ServiceCard";
import { Team } from "@/components/services/MeetProvider";
import { ProviderAway } from "@/components/services/ProviderAway";
import { WorkGallery } from "@/components/services/WorkGallery";
import { Badge, Button, EmptyState, ErrorState, Icon, Media, Rating, ScreenHeader, SectionHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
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
  const { bottom } = useSafeAreaInsets();
  const { requireAuth } = useRequireAuth();
  const { store } = useStore({ storeId });
  const { services, problem, refresh, isLoading } = useServiceList(storeId);
  // Who they are, and their past work, come with any one of their listings.
  const { service } = useService(services[0]?.id ?? "");
  const { categories } = useServiceCategories();
  const [seen, setSeen] = useState(false);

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
        <ServiceCardSkeleton />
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
    body = (
      <ScrollView
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(event) => {
          if (!seen && event.nativeEvent.contentOffset.y > 120) setSeen(true);
        }}
        contentContainerStyle={{ paddingBottom: bottom + 48 }}
      >
        <View style={[wide, styles.main]}>
          <View style={styles.head}>
            <Media source={provider?.logoUrl ?? store?.imageUrl} name={name} width={72} style={styles.logo} />
            <View style={styles.fill}>
              <Txt variant="title">{name}</Txt>
              {provider?.city ? (
                <View style={styles.line}>
                  <Icon name="map-pin" size={15} color={colors.muted} />
                  <Txt variant="label" weight="regular" color="muted">
                    {provider.city}
                  </Txt>
                </View>
              ) : null}
            </View>
          </View>
          <View style={styles.badges}>
            {verified ? <Badge icon="badge-check" tone="success" label="Checked by ODOS" /> : null}
            {provider?.rating && provider.reviewCount ? <Rating value={provider.rating} count={provider.reviewCount} /> : null}
          </View>
          {store?.isOnVacation ? (
            <View style={styles.away}>
              <ProviderAway name={name} message={store.vacationMessage?.trim() || null} />
            </View>
          ) : null}
          {provider?.bio || provider?.headline ? <Txt style={styles.bio}>{provider.bio ?? provider.headline}</Txt> : null}
          {trades.length || provider?.yearsExperience ? (
            <View style={styles.badges}>
              {trades.map((trade) => (
                <Badge key={trade} label={trade} />
              ))}
              {provider?.yearsExperience ? <Badge label={`${provider.yearsExperience} ${provider.yearsExperience === 1 ? "year" : "years"} on the job`} /> : null}
            </View>
          ) : null}
          <View style={styles.actions}>
            <Button label="Send a message" icon="message-circle" variant="outline" onPress={message} />
            {sellsProducts ? <Button label="Visit the shop" icon="store" variant="ghost" onPress={openShop} /> : null}
          </View>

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
      <ScreenHeader />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, minWidth: 0 },
  loading: { gap: 28, paddingTop: 12 },
  main: { paddingTop: 4 },
  head: { flexDirection: "row", alignItems: "center", gap: 16 },
  logo: { width: 72, height: 72, borderRadius: radius.sheet },
  line: { flexDirection: "row", alignItems: "center", gap: 5, marginTop: 2 },
  badges: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 8, marginTop: 14 },
  away: { marginTop: 16 },
  bio: { marginTop: 14 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 18 },
  section: { marginTop: 36 },
  grid: { gap: 28 },
  two: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  half: { width: "48.5%" },
  gallery: { marginTop: 40, width: "100%", maxWidth: 720, alignSelf: "center" },
  rest: { marginTop: 40, gap: 36 },
  credential: { flexDirection: "row", gap: 10, paddingVertical: 6 },
  tight: { marginBottom: 6 },
});
