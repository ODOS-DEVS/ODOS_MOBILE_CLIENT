import { Icon, IconButton, Media, Press, Rating, Txt } from "@/components/ui";
import { galleryHeight } from "@/components/product/ProductGallery";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceDetail, ServiceProvider } from "@/types/service";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BAR = 52;
const MOST = 8;

export function useHeroHeight() {
  const { width, height } = useWindowDimensions();
  return galleryHeight(width, height);
}

export const openProvider = (storeId: string) =>
  router.push({ pathname: "/(root)/screens/services/provider/[storeId]" as never, params: { storeId } } as never);

/** Buttons over the photo, which turn into a titled bar once it has scrolled away. */
export function ServiceHeader({ title, scrollY, solidAt, onShare }: { title: string; scrollY: Animated.Value; solidAt: number; onShare: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const solid = scrollY.interpolate({ inputRange: [Math.max(0, solidAt - 60), solidAt], outputRange: [0, 1], extrapolate: "clamp" });
  return (
    <View pointerEvents="box-none" style={[styles.header, { height: insets.top + BAR, paddingTop: insets.top }]}>
      <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, opacity: solid }]} />
      <IconButton icon="arrow-left" variant="overlay" size={38} label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(root)/screens/services"))} />
      <Animated.View style={[styles.title, { opacity: solid }]} importantForAccessibility="no-hide-descendants">
        <Txt variant="label" weight="bold" numberOfLines={1}>
          {title}
        </Txt>
      </Animated.View>
      <IconButton icon="share" variant="overlay" size={38} iconSize={18} label="Share this service" onPress={onShare} />
    </View>
  );
}

/** The work itself, edge to edge, one photo at a time. */
export function ServiceHero({ service }: { service: ServiceDetail }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const height = useHeroHeight();
  const [at, setAt] = useState(0);
  const photos = useMemo(() => {
    const found = [service.imageUrl, ...service.images, ...service.projects.map((project) => project.coverUrl), service.provider?.coverUrl].filter((url): url is string => Boolean(url));
    return [...new Set(found)].slice(0, MOST);
  }, [service]);

  return (
    <View>
      {photos.length > 1 ? (
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={(event) => setAt(Math.round(event.nativeEvent.contentOffset.x / width))}
        >
          {photos.map((url, index) => (
            <Media key={url} source={url} name={service.title} width={width} alt={`${service.title}, photo ${index + 1} of ${photos.length}`} style={{ width, height }} />
          ))}
        </ScrollView>
      ) : (
        <Media source={photos[0]} name={service.title} width={width} style={{ width, height }} />
      )}
      {photos.length > 1 ? (
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={[styles.pager, { backgroundColor: colors.scrim }]}>
          <Txt variant="caption" weight="bold" color="onImage" tabular>
            {at + 1} of {photos.length}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

/** Who does the work: their mark, their name, and whether ODOS has checked them. Opens their page. */
export function ProviderCard({ service }: { service: ServiceDetail }) {
  const { colors } = useTheme();
  const { provider } = service;
  const name = provider?.name ?? service.providerName;
  if (!name) return null;
  const verified = (provider?.verification ?? service.providerVerification) === "verified";
  const city = provider?.city ?? service.providerCity;
  return (
    <Press
      sink={0.98}
      disabled={!provider}
      onPress={() => provider && openProvider(provider.storeId)}
      accessibilityLabel={`${name}${verified ? ", checked by ODOS" : ""}${city ? `, ${city}` : ""}`}
      accessibilityHint="Opens everything they offer"
      style={[styles.card, { borderColor: colors.line }]}
    >
      <Media source={provider?.logoUrl} name={name} width={44} style={styles.logo} />
      <View style={styles.words}>
        <View style={styles.line}>
          <Txt variant="label" weight="bold" numberOfLines={1} style={styles.shrink}>
            {name}
          </Txt>
          {verified ? <Icon name="badge-check" size={15} color={colors.accentInk} /> : null}
        </View>
        <Txt variant="small" color="muted" numberOfLines={2}>
          {[verified ? "Checked by ODOS" : null, city].filter(Boolean).join(", ") || "See everything they do"}
        </Txt>
      </View>
      {provider ? <Icon name="chevron-right" size={18} color={colors.muted} /> : null}
    </Press>
  );
}

/** The few facts that say whether to trust someone. Only what ODOS knows: a missing one is left out, never shown as nought. */
export function ProofNumbers({ provider, rating, reviews }: { provider: ServiceProvider | null; rating: number | null; reviews: number }) {
  // Beside one service, its own reviews. The provider's stand in until it has some.
  const count = reviews || (provider?.reviewCount ?? 0);
  const stars = reviews ? rating : provider?.rating;
  const jobs = provider?.completedJobs ?? 0;
  const years = provider?.yearsExperience ?? 0;
  const facts = [
    jobs > 0 ? `${jobs} ${jobs === 1 ? "job" : "jobs"} done` : null,
    years > 0 ? `${years} ${years === 1 ? "year" : "years"} of experience` : null,
  ].filter(Boolean);
  const rated = count > 0 && Boolean(stars);
  if (!facts.length && !rated) return null;
  return (
    <View style={styles.proof}>
      {rated ? <Rating value={stars!} count={count} /> : null}
      {facts.length ? (
        <Txt variant="small" color="muted" tabular style={styles.shrink}>
          {facts.join(", ")}
        </Txt>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 16 },
  title: { flex: 1 },
  pager: { position: "absolute", bottom: 12, alignSelf: "center", borderRadius: radius.full, paddingHorizontal: 10, paddingVertical: 5 },
  card: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12 },
  logo: { width: 44, height: 44, borderRadius: 22 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: 5 },
  shrink: { flexShrink: 1 },
  proof: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 10, rowGap: 2 },
});
