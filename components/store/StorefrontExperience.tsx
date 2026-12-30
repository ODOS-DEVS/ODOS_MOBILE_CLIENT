import { Awning } from "@/components/brand/Awning";
import { closedWords } from "@/components/cards/StoreCard";
import type { Cloth } from "@/components/catalog/PageIntro";
import { Button, Icon, IconButton, Media, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { useSaveStore } from "@/hooks/useSavedStores";
import { useIsFocused } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { Animated, Linking, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BAR = 60;
const LOGO = 76;
const WINDOW = 232;
/** How far to scroll before the name has gone under the bar. */
const STORE_NAME_GONE = 110;

/** The top edge of the shop's sign. It stays while the page scrolls, and takes the name once the sign has gone. */
export function StoreBar({
  title,
  cloth,
  scrollY,
  onBack,
  onSearch,
  onShare,
}: {
  title: string;
  cloth: Cloth;
  scrollY: Animated.Value;
  onBack: () => void;
  onSearch?: () => void;
  onShare: () => void;
}) {
  const { top } = useSafeAreaInsets();
  const focused = useIsFocused();
  const named = scrollY.interpolate({ inputRange: [STORE_NAME_GONE - 40, STORE_NAME_GONE], outputRange: [0, 1], extrapolate: "clamp" });
  return (
    <View style={[styles.bar, { height: top + BAR, paddingTop: top, backgroundColor: cloth.fill }]}>
      {focused ? <StatusBar style={cloth.ink === "#ffffff" ? "light" : "dark"} /> : null}
      <IconButton icon="arrow-left" variant="soft" label="Back" onPress={onBack} />
      <Animated.View style={[styles.grow, { opacity: named }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Txt variant="subheading" numberOfLines={1} style={{ color: cloth.ink }}>
          {title}
        </Txt>
      </Animated.View>
      {onSearch ? <IconButton icon="search" variant="soft" label={`Search ${title}`} onPress={onSearch} /> : null}
      <IconButton icon="share" variant="soft" label="Share this store" onPress={onShare} />
    </View>
  );
}

/** The shop front: its sign, the awning, and the window under it. Then the two ways to keep in touch. */
export function StoreTop({ store, cloth, inset, width, onChat }: { store: StoreItem; cloth: Cloth; inset: number; width: number; onChat: () => void }) {
  const { colors } = useTheme();
  const { isSaved, isSaving, toggle } = useSaveStore(store);
  const ink = { color: cloth.ink };
  const place = [store.city, store.region].filter((part, index, all) => part && all.indexOf(part) === index).join(", ");
  const rated = typeof store.rating === "number" && store.rating > 0;
  const closed = closedWords(store);

  return (
    <View>
      <View pointerEvents="none" style={[styles.above, { backgroundColor: cloth.fill }]} />
      <View style={[styles.sign, { backgroundColor: cloth.fill, paddingHorizontal: inset }]}>
        <View style={styles.grow}>
          <View accessible accessibilityRole="header" accessibilityLabel={`${store.title}${store.verified ? ", checked by ODOS" : ""}`}>
            <Txt variant="hero" accessibilityRole="none" maxFontSizeMultiplier={1.3} style={[styles.name, ink]}>
              {store.title}
            </Txt>
          </View>
          <View style={styles.about}>
            {store.verified ? (
              <View style={styles.fact}>
                <Icon name="badge-check" size={17} color={cloth.ink} strokeWidth={2.4} />
                <Txt variant="small" weight="semibold" style={ink}>
                  Checked by ODOS
                </Txt>
              </View>
            ) : null}
            {rated ? (
              <View style={styles.fact} accessible accessibilityLabel={`Rated ${store.rating!.toFixed(1)} out of 5`}>
                <Icon name="star" size={15} color={cloth.ink} filled />
                <Txt variant="small" weight="bold" tabular style={ink}>
                  {store.rating!.toFixed(1)}
                </Txt>
              </View>
            ) : null}
            {place ? (
              <Txt variant="small" weight="semibold" style={ink}>
                {place}
              </Txt>
            ) : null}
          </View>
        </View>
        {store.logoImage ? <Media source={store.logoImage} name={store.title} width={LOGO} style={[styles.logo, { borderColor: colors.onImage }]} /> : null}
      </View>
      <View style={[styles.window, { backgroundColor: colors.surfaceMuted }]}>
        <Media source={store.imageBanner ?? store.image} name={store.title} width={width} style={StyleSheet.absoluteFill} />
        <Awning width={width} fill={cloth.fill} height={38} strips={9} />
        {closed ? (
          <View style={[styles.closed, { backgroundColor: colors.surface }]}>
            <Txt variant="label" weight="bold">
              {store.isOnVacation ? "On a break" : `Closed. ${closed}`}
            </Txt>
          </View>
        ) : null}
      </View>
      <View style={[styles.actions, { paddingHorizontal: inset }]}>
        <Button size="lg" label="Chat" icon="message-circle" onPress={onChat} style={styles.grow} accessibilityLabel={`Chat with ${store.title}`} />
        <Button
          size="lg"
          label={isSaved ? "Saved" : "Save"}
          icon={isSaved ? "bookmark" : "bookmark-outline"}
          variant="outline"
          loading={isSaving}
          onPress={() => void toggle()}
          style={styles.grow}
          accessibilityLabel={isSaved ? `Remove ${store.title} from saved stores` : `Save ${store.title}`}
        />
        {store.phone ? (
          <IconButton icon="phone" variant="soft" size={58} iconSize={22} label={`Call ${store.title}`} onPress={() => void Linking.openURL(`tel:${store.phone}`)} style={styles.call} />
        ) : null}
      </View>
      {store.isOnVacation ? (
        <Txt color="muted" style={[styles.away, { paddingHorizontal: inset }]}>
          {store.vacationMessage || "This shop is not taking orders. Save it to find it again when it is back."}
        </Txt>
      ) : null}
    </View>
  );
}

/** The same shapes while the shop is on its way. */
export function StoreWaiting({ inset }: { inset: number }) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View accessibilityLabel="Loading the store" style={[styles.waiting, { backgroundColor: colors.background, paddingTop: top + BAR }]}>
      <View style={{ paddingHorizontal: inset, gap: 12 }}>
        <Skeleton width="70%" height={40} />
        <Skeleton width="45%" height={18} />
      </View>
      <Skeleton height={WINDOW} round={radius.sheet} />
      <View style={[styles.actions, { paddingHorizontal: inset }]}>
        <Skeleton height={58} round={20} style={styles.grow} />
        <Skeleton height={58} round={20} style={styles.grow} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1, minWidth: 0 },
  bar: { flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14 },
  above: { position: "absolute", left: 0, right: 0, bottom: "100%", height: 600 },
  sign: { flexDirection: "row", alignItems: "center", gap: 14, paddingTop: 6, paddingBottom: 20 },
  name: { fontSize: 34, lineHeight: 38, letterSpacing: -1.4 },
  about: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 4, marginTop: 8 },
  fact: { flexDirection: "row", alignItems: "center", gap: 4 },
  logo: { width: LOGO, height: LOGO, borderRadius: LOGO / 2, borderWidth: 3 },
  window: { height: WINDOW, overflow: "hidden", borderBottomLeftRadius: radius.sheet, borderBottomRightRadius: radius.sheet, borderCurve: "continuous" },
  closed: { position: "absolute", left: 16, bottom: 16, maxWidth: "88%", borderRadius: radius.full, paddingHorizontal: 14, paddingVertical: 8 },
  actions: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 16 },
  call: { borderRadius: 20 },
  away: { marginTop: 14 },
  waiting: { flex: 1, gap: 18 },
});
