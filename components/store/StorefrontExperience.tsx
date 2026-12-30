import { closedWords } from "@/components/cards/StoreCard";
import { Button, formatPrice, Icon, IconButton, Media, Notice, Press, Skeleton, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { useSaveStore } from "@/hooks/useSavedStores";
import { computeStoreOpenStatus, formatTimeLabel, getDayKey } from "@/utils/storeHours";
import { router } from "expo-router";
import React from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const LOGO = 60;
/** How much of the card sits on the cover. */
const OVERLAP = 44;

/** The cover runs up under the clock, and stops growing on a tablet. */
export const coverHeight = (width: number, top: number) => top + Math.min(Math.round(width * 0.46), 280);

export const openStoreMap = ({ id, title }: Pick<StoreItem, "id" | "title">) =>
  router.push({ pathname: "/(root)/screens/stores/map", params: { storeId: id, title } });

/** When the shop can serve someone, in a few words. Nothing when it keeps no hours. */
function hoursWords(store: StoreItem) {
  const closed = closedWords(store);
  if (closed) return closed;
  if (!computeStoreOpenStatus(store.businessHours)) return null;
  const closes = formatTimeLabel(store.businessHours?.[getDayKey(new Date())]?.close);
  return closes ? `Open until ${closes.replace(":00", "")}` : "Open now";
}

/** One number about the shop, with what it is under it. */
function Figure({ value, label, icon, onPress }: { value: string; label: string; icon?: IconName; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Press onPress={onPress} accessibilityLabel={`${label}: ${value}`} style={styles.figure}>
      <View style={styles.value}>
        {icon ? <Icon name={icon} size={14} color={colors.accent} filled /> : null}
        <Txt variant="subheading" weight="bold" tabular numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>
          {value}
        </Txt>
      </View>
      <Txt variant="caption" color="muted" numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {label}
      </Txt>
    </Press>
  );
}

export type StoreSide = "shop" | "services" | "reviews" | "about";

/** The top of a shop's page: its cover, then who it is and the figures that matter before buying, then save and message. */
export function StoreTop({
  store,
  loaded,
  offer,
  hasReviews,
  deliveryToYou,
  inset,
  width,
  onChat,
  onGo,
}: {
  store: StoreItem;
  /** False while only what the card knew is here. */
  loaded: boolean;
  /** What it lists, such as "26" products. Null while that is being counted. */
  offer: { count: string; label: string; side: StoreSide } | null;
  hasReviews: boolean;
  deliveryToYou: number | null;
  inset: number;
  width: number;
  onChat: () => void;
  onGo: (side: StoreSide) => void;
}) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  const { isSaved, isSaving, toggle } = useSaveStore(store);
  const place = store.city ?? store.region;
  const about = [store.category, place].filter(Boolean).join(", ");
  const hours = hoursWords(store);
  const isOpen = Boolean(hours) && !closedWords(store);
  const from = deliveryToYou ?? store.deliveryFeeFrom;
  const delivers = loaded && !store.isOnVacation && offer?.side !== "services";
  const rated = typeof store.rating === "number" && store.rating > 0;

  return (
    <View>
      <Media source={store.imageBanner ?? store.image} name={store.title} width={width} style={{ width, height: coverHeight(width, top) }} />
      <View style={[styles.card, { marginHorizontal: inset, borderColor: colors.line, backgroundColor: colors.background }]}>
        <View style={styles.head}>
          <Media source={store.logoImage ?? store.image} name={store.title} width={LOGO} style={styles.logo} />
          <View style={styles.who}>
            <View style={styles.name} accessible accessibilityRole="header" accessibilityLabel={`${store.title}${store.verified ? ", checked by ODOS" : ""}`}>
              <Txt variant="heading" accessibilityRole="none" numberOfLines={2} style={styles.shrink}>
                {store.title}
              </Txt>
              {store.verified ? <Icon name="badge-check" size={17} color={colors.accentInk} strokeWidth={2.25} /> : null}
            </View>
            {about ? (
              <Press onPress={() => openStoreMap(store)} hitSlop={8} accessibilityRole="link" accessibilityLabel={`${about}. See it on the map`}>
                <Txt variant="small" color="muted" numberOfLines={1}>
                  {about}
                </Txt>
              </Press>
            ) : null}
            {hours ? (
              <View style={styles.hours}>
                <View style={[styles.lamp, { backgroundColor: isOpen ? colors.accent : colors.muted }]} />
                <Txt variant="small" weight="medium">
                  {hours}
                </Txt>
              </View>
            ) : null}
          </View>
        </View>

        {loaded ? (
          <View style={[styles.figures, { borderTopColor: colors.line }]}>
            {rated ? <Figure icon="star" value={store.rating!.toFixed(1)} label="Rating" onPress={() => onGo(hasReviews ? "reviews" : "about")} /> : null}
            {offer ? <Figure value={offer.count} label={offer.label} onPress={() => onGo(offer.side)} /> : null}
            {delivers ? (
              <Figure
                value={typeof from !== "number" ? "By distance" : from <= 0 ? "Free" : formatPrice(from)}
                label={typeof from !== "number" || from <= 0 ? "Delivery" : "Delivery from"}
                onPress={() => onGo("about")}
              />
            ) : null}
          </View>
        ) : (
          <Skeleton height={44} />
        )}
        {delivers && store.deliveryBadge && from !== 0 ? (
          <View style={[styles.badge, { backgroundColor: colors.accentSoft }]}>
            <Icon name="motorbike" size={16} color={colors.accentInk} />
            <Txt variant="small" weight="semibold" color="accentInk" style={styles.shrink}>
              {store.deliveryBadge.replace(/^Free over/, "Free delivery over")}
            </Txt>
          </View>
        ) : null}
      </View>

      <View style={[styles.actions, { paddingHorizontal: inset }]}>
        <Button
          label={isSaved ? "Saved" : "Save"}
          icon={isSaved ? "bookmark" : "bookmark-outline"}
          variant={isSaved ? "outline" : "primary"}
          loading={isSaving}
          onPress={() => void toggle()}
          style={styles.action}
          accessibilityLabel={isSaved ? `Remove ${store.title} from saved shops` : `Save ${store.title}`}
        />
        <Button label="Message" icon="message-circle" variant="outline" onPress={onChat} style={styles.action} accessibilityLabel={`Message ${store.title}`} />
        {store.phone ? (
          <IconButton icon="phone" variant="soft" size={46} label={`Call ${store.title}`} onPress={() => void Linking.openURL(`tel:${store.phone}`)} style={styles.call} />
        ) : null}
      </View>
      {store.isOnVacation ? (
        <Notice message={store.vacationMessage || "This shop is not taking orders. Save it to find it again when it is back."} style={{ marginHorizontal: inset, marginTop: 14 }} />
      ) : null}
    </View>
  );
}

/** The same shapes while the shop is on its way. */
export function StoreWaiting({ inset, width, onBack }: { inset: number; width: number; onBack: () => void }) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  return (
    <View accessibilityLabel="Loading the shop" style={[styles.screen, { backgroundColor: colors.background }]}>
      <Skeleton round={0} height={coverHeight(width, top)} />
      <IconButton icon="arrow-left" variant="overlay" size={38} label="Back" onPress={onBack} style={[styles.back, { top: top + 7 }]} />
      <View style={[styles.card, { marginHorizontal: inset, borderColor: colors.line, backgroundColor: colors.background }]}>
        <Skeleton width="60%" height={20} />
        <Skeleton width="80%" height={14} />
        <Skeleton height={44} />
      </View>
      <Skeleton height={46} round={12} style={{ marginHorizontal: inset, marginTop: 12 }} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  shrink: { flexShrink: 1 },
  back: { position: "absolute", left: 16 },
  card: { marginTop: -OVERLAP, borderWidth: 1, borderRadius: radius.xl, borderCurve: "continuous", padding: 14, gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: { width: LOGO, height: LOGO, borderRadius: LOGO / 2 },
  who: { flex: 1, minWidth: 0, gap: 2 },
  name: { flexDirection: "row", alignItems: "center", gap: 5 },
  hours: { flexDirection: "row", alignItems: "center", gap: 6 },
  lamp: { width: 7, height: 7, borderRadius: 4 },
  figures: { flexDirection: "row", borderTopWidth: 1, paddingTop: 12 },
  figure: { flex: 1, minWidth: 0, alignItems: "center", gap: 1, paddingHorizontal: 4 },
  value: { flexDirection: "row", alignItems: "center", gap: 4 },
  badge: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8 },
  action: { flex: 1, minWidth: 0, paddingHorizontal: 10 },
  actions: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  call: { borderRadius: 12 },
});
