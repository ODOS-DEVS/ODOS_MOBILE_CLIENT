import { CarouselDots, Icon, IconButton, Media, Press, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceDetail, ServiceProvider } from "@/types/service";
import { router } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import { Animated, ScrollView, StyleSheet, useWindowDimensions, View, type ScrollViewInstance } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BAR = 56;
const MOST = 8;

export function useHeroHeight() {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  return Math.round(Math.min(width * 0.98, height * 0.46, 460)) + Math.round(top / 2);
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
      <IconButton icon="arrow-left" variant="overlay" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace("/(root)/screens/services"))} />
      <Animated.View style={[styles.title, { opacity: solid }]} importantForAccessibility="no-hide-descendants">
        <Txt variant="subheading" numberOfLines={1}>
          {title}
        </Txt>
      </Animated.View>
      <IconButton icon="share" variant="overlay" label="Share this service" onPress={onShare} />
    </View>
  );
}

/** The work itself, edge to edge, one photo at a time. The page slides up over it. */
export function ServiceHero({ service }: { service: ServiceDetail }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const height = useHeroHeight();
  const pager = useRef<ScrollViewInstance>(null);
  const [at, setAt] = useState(0);
  const photos = useMemo(() => {
    const found = [service.imageUrl, ...service.images, ...service.projects.map((project) => project.coverUrl), service.provider?.coverUrl].filter((url): url is string => Boolean(url));
    return [...new Set(found)].slice(0, MOST);
  }, [service]);

  return (
    <View>
      {photos.length > 1 ? (
        <ScrollView
          ref={pager}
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
      <View style={[styles.lip, { backgroundColor: colors.background }]}>
        <CarouselDots count={photos.length} activeIndex={at} onSelectIndex={(index) => pager.current?.scrollTo({ x: index * width, animated: true })} />
      </View>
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
      style={[styles.card, { backgroundColor: colors.surfaceMuted }]}
    >
      <Media source={provider?.logoUrl} name={name} width={60} style={styles.logo} />
      <View style={styles.words}>
        <View style={styles.line}>
          <Txt variant="subheading" numberOfLines={2} style={styles.shrink}>
            {name}
          </Txt>
          {verified ? <Icon name="badge-check" size={19} strokeWidth={2.3} color={colors.success} /> : null}
        </View>
        <Txt variant="small" color="muted" numberOfLines={2}>
          {[verified ? "Checked by ODOS" : null, city].filter(Boolean).join(", ") || "See everything they do"}
        </Txt>
      </View>
      {provider ? <Icon name="chevron-right" size={20} color={colors.muted} /> : null}
    </Press>
  );
}

/** The few numbers that say whether to trust someone. Only what ODOS knows: a missing one is left out, never shown as nought. */
export function ProofNumbers({ provider, rating, reviews }: { provider: ServiceProvider | null; rating: number | null; reviews: number }) {
  const { colors } = useTheme();
  const count = provider?.reviewCount || reviews;
  const stars = provider?.rating || rating;
  const jobs = provider?.completedJobs ?? 0;
  const years = provider?.yearsExperience ?? 0;
  const numbers = [
    jobs > 0 ? { value: String(jobs), label: jobs === 1 ? "job done here" : "jobs done here" } : null,
    years > 0 ? { value: String(years), label: years === 1 ? "year at it" : "years at it" } : null,
  ].filter((item) => item !== null);
  const rated = count > 0 && Boolean(stars);
  if (!numbers.length && !rated) return null;
  return (
    <View style={styles.numbers}>
      {rated ? (
        <View accessible accessibilityLabel={`Rated ${stars!.toFixed(1)} from ${count} ${count === 1 ? "review" : "reviews"}`} style={styles.number}>
          <View style={styles.line}>
            <Icon name="star" size={18} color={colors.warning} filled />
            <Txt variant="heading" accessibilityRole="none" weight="extrabold" tabular>
              {stars!.toFixed(1)}
            </Txt>
          </View>
          <Txt variant="small" color="muted">{`${count} ${count === 1 ? "review" : "reviews"}`}</Txt>
        </View>
      ) : null}
      {numbers.map((item) => (
        <View key={item.label} accessible style={styles.number}>
          <Txt variant="heading" accessibilityRole="none" weight="extrabold" tabular>
            {item.value}
          </Txt>
          <Txt variant="small" color="muted">
            {item.label}
          </Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16 },
  title: { flex: 1 },
  lip: { minHeight: 32, marginTop: -28, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderCurve: "continuous" },
  card: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: radius.xl, borderCurve: "continuous", padding: 14, paddingRight: 18 },
  logo: { width: 60, height: 60, borderRadius: 30 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  line: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1 },
  numbers: { flexDirection: "row", gap: 12, paddingHorizontal: 4 },
  number: { flex: 1, gap: 2, justifyContent: "flex-end" },
});
