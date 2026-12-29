import { Button, Icon, IconButton, Media, Rating, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { useSaveStore } from "@/hooks/useSavedStores";
import { closedWords } from "@/components/cards/StoreCard";
import React from "react";
import { Animated, Linking, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Below the status bar. The loading page keeps the same height, so nothing jumps. */
export const STOREFRONT_COVER_HEIGHT = 176;
const BAR = 52;

/** Buttons over the cover, which become a bar with the shop's name once the cover has scrolled away. */
export function StoreBar({
  title,
  scrollY,
  solidAt,
  onBack,
  onShare,
}: {
  title: string;
  scrollY: Animated.Value;
  solidAt: number;
  onBack: () => void;
  onShare: () => void;
}) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  const solid = scrollY.interpolate({ inputRange: [solidAt - 48, solidAt], outputRange: [0, 1], extrapolate: "clamp" });
  return (
    <View pointerEvents="box-none" style={[styles.bar, { height: top + BAR, paddingTop: top }]}>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { backgroundColor: colors.background, borderBottomWidth: 1, borderBottomColor: colors.line, opacity: solid }]}
      />
      <IconButton icon="arrow-left" variant="overlay" size={40} label="Back" onPress={onBack} />
      <Animated.View style={[styles.barTitle, { opacity: solid }]} importantForAccessibility="no-hide-descendants">
        <Txt variant="label" weight="semibold" numberOfLines={1}>
          {title}
        </Txt>
      </Animated.View>
      <IconButton icon="share" variant="overlay" size={40} label="Share this store" onPress={onShare} />
    </View>
  );
}

/** The shop's own cover and logo, who it is, and how to reach it. */
export function StoreTop({
  store,
  scrollY,
  inset,
  width,
  onChat,
}: {
  store: StoreItem;
  scrollY: Animated.Value;
  inset: number;
  width: number;
  onChat: () => void;
}) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  const { isSaved, isSaving, toggle } = useSaveStore(store);
  const height = STOREFRONT_COVER_HEIGHT + top;
  // Pulling down stretches the cover from its bottom edge instead of showing a gap above it.
  const stretch = scrollY.interpolate({ inputRange: [-height, 0], outputRange: [2, 1], extrapolateRight: "clamp" });
  const place = [store.city, store.region].filter((part, index, all) => part && all.indexOf(part) === index).join(", ");
  const rated = typeof store.rating === "number" && store.rating > 0;

  return (
    <View>
      <Animated.View style={{ height, transformOrigin: "bottom", transform: [{ scale: stretch }] }}>
        <Media source={store.imageBanner ?? store.image} name={store.title} width={width} style={{ width, height }} />
      </Animated.View>
      <View style={{ paddingHorizontal: inset }}>
        <View style={[styles.logo, { borderColor: colors.background, backgroundColor: colors.background }]}>
          <Media source={store.logoImage} name={store.title} width={LOGO} style={styles.mark} />
        </View>
        <View style={styles.name} accessible accessibilityRole="header" accessibilityLabel={`${store.title}${store.verified ? ", verified by ODOS" : ""}`}>
          <Txt variant="title" style={styles.shrink}>
            {store.title}
          </Txt>
          {store.verified ? <Icon name="badge-check" size={22} color={colors.accentInk} /> : null}
        </View>
        <View style={styles.about}>
          {rated ? <Rating value={store.rating!} /> : <Txt variant="small">New on ODOS</Txt>}
          {store.category ? (
            <Txt variant="small" color="muted">
              {store.category}
            </Txt>
          ) : null}
          {place ? (
            <View style={styles.place}>
              <Icon name="map-pin" size={14} color={colors.muted} />
              <Txt variant="small" color="muted">
                {place}
              </Txt>
            </View>
          ) : null}
        </View>
        <View style={styles.actions}>
          <Button label="Chat" icon="message-circle" onPress={onChat} style={styles.grow} accessibilityLabel={`Chat with ${store.title}`} />
          <Button
            label={isSaved ? "Saved" : "Save store"}
            icon={isSaved ? "bookmark" : "bookmark-outline"}
            variant="outline"
            loading={isSaving}
            onPress={() => void toggle()}
            style={styles.grow}
            accessibilityLabel={isSaved ? `Remove ${store.title} from saved stores` : `Save ${store.title}`}
          />
          {store.phone ? (
            <IconButton icon="phone" variant="outline" label={`Call ${store.title}`} onPress={() => void Linking.openURL(`tel:${store.phone}`)} />
          ) : null}
        </View>
        {store.isOnVacation ? (
          <View style={[styles.away, { backgroundColor: colors.surfaceMuted }]}>
            <Txt variant="label" weight="semibold">
              On vacation, not taking orders
            </Txt>
            <Txt variant="small" color="muted">
              {store.vacationMessage || "Save this store to find it again when it is back."}
            </Txt>
          </View>
        ) : closedWords(store) ? (
          <Txt variant="small" color="muted" style={styles.closed}>
            Closed now. {closedWords(store)}. You can still order.
          </Txt>
        ) : null}
      </View>
    </View>
  );
}

const LOGO = 80;

const styles = StyleSheet.create({
  bar: { position: "absolute", top: 0, left: 0, right: 0, zIndex: 10, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 12 },
  barTitle: { flex: 1 },
  logo: { alignSelf: "flex-start", marginTop: -44, borderWidth: 4, borderRadius: radius.sheet + 4 },
  mark: { width: LOGO, height: LOGO, borderRadius: radius.sheet },
  name: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  shrink: { flexShrink: 1 },
  about: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 4, marginTop: 6 },
  place: { flexDirection: "row", alignItems: "center", gap: 4 },
  actions: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 18 },
  grow: { flex: 1 },
  away: { borderRadius: radius.md, gap: 2, marginTop: 16, padding: 14 },
  closed: { marginTop: 12 },
});
