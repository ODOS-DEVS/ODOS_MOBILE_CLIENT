import { Icon, IconButton, Media, Press, Rating, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceDetail } from "@/types/service";
import { router } from "expo-router";
import React from "react";
import { Animated, StyleSheet, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BAR = 52;

export function useHeroHeight() {
  const { width, height } = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  return Math.round(Math.min(width * 0.62, height * 0.36, 380)) + top;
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
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, borderBottomWidth: 1, borderBottomColor: colors.line, opacity: solid }]}
      />
      <IconButton
        icon="arrow-left"
        variant="overlay"
        size={40}
        label="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace("/(root)/screens/services"))}
      />
      <Animated.View style={[styles.title, { opacity: solid }]} importantForAccessibility="no-hide-descendants">
        <Txt variant="label" weight="semibold" numberOfLines={1}>
          {title}
        </Txt>
      </Animated.View>
      <IconButton icon="share" variant="overlay" size={40} label="Share this service" onPress={onShare} />
    </View>
  );
}

/** Who does the work: their own cover, their mark over its edge, and the few numbers that say whether to trust them. */
export function ServiceHero({ service, inset }: { service: ServiceDetail; inset: number }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const height = useHeroHeight();
  const { provider } = service;
  const name = provider?.name ?? service.providerName ?? service.title;
  const verified = (provider?.verification ?? service.providerVerification) === "verified";
  const city = provider?.city ?? service.providerCity;
  const cover = provider?.coverUrl ?? service.projects.find((project) => project.coverUrl)?.coverUrl ?? service.images[0] ?? null;

  return (
    <View>
      <Media source={cover} name={name} width={width} style={{ width, height }} />
      <View style={{ paddingHorizontal: inset }}>
        <View style={[styles.logo, { borderColor: colors.background, backgroundColor: colors.background }]}>
          <Media source={provider?.logoUrl} name={name} width={72} style={styles.mark} />
        </View>
        <Press
          sink={0.99}
          disabled={!provider}
          onPress={() => provider && openProvider(provider.storeId)}
          accessibilityLabel={`${name}${verified ? ", verified by ODOS" : ""}${city ? `, ${city}` : ""}`}
          accessibilityHint="Opens everything they offer"
          style={styles.who}
        >
          <View style={styles.name}>
            <Txt variant="subheading" style={styles.shrink}>
              {name}
            </Txt>
            {verified ? <Icon name="badge-check" size={18} color={colors.success} /> : null}
          </View>
          {city ? (
            <View style={styles.city}>
              <Icon name="map-pin" size={14} color={colors.muted} />
              <Txt variant="small" color="muted">
                {city}
              </Txt>
            </View>
          ) : null}
        </Press>
        <Stats service={service} />
      </View>
    </View>
  );
}

/** Only what ODOS knows. A missing number is left out, never shown as nought. */
function Stats({ service }: { service: ServiceDetail }) {
  const { colors } = useTheme();
  const { provider } = service;
  const reviews = provider?.reviewCount ?? service.reviewCount;
  const rating = provider?.rating || service.rating;
  const jobs = provider?.completedJobs ?? 0;
  const years = provider?.yearsExperience ?? 0;
  const facts = [
    jobs > 0 ? `${jobs} ${jobs === 1 ? "job" : "jobs"} completed on ODOS` : null,
    years > 0 ? `${years} ${years === 1 ? "year" : "years"} in the trade` : null,
  ].filter((fact) => fact !== null);
  if (!facts.length && !(reviews > 0 && rating)) return null;
  return (
    <View style={styles.stats}>
      {reviews > 0 && rating ? <Rating value={rating} count={reviews} /> : null}
      {facts.map((fact) => (
        <View key={fact} style={styles.city}>
          <Icon name="check" size={14} color={colors.success} />
          <Txt variant="small">{fact}</Txt>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12 },
  title: { flex: 1 },
  logo: { alignSelf: "flex-start", marginTop: -40, borderWidth: 4, borderRadius: radius.sheet + 4 },
  mark: { width: 72, height: 72, borderRadius: radius.sheet },
  who: { alignSelf: "flex-start", minHeight: 48, justifyContent: "center", gap: 2, marginTop: 4 },
  name: { flexDirection: "row", alignItems: "center", gap: 6 },
  shrink: { flexShrink: 1 },
  city: { flexDirection: "row", alignItems: "center", gap: 5 },
  stats: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 16, rowGap: 6, marginTop: 4 },
});
