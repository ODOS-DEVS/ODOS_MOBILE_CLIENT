import { Icon } from "@/components/ui/Icon";
import { formatPrice } from "@/components/ui/formatMoney";
import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { computeStoreOpenStatus, formatNextOpenLabel } from "@/utils/storeHours";
import { router } from "expo-router";
import React, { useMemo } from "react";
import { StyleSheet, View } from "react-native";

export const openStore = (store: Pick<StoreItem, "id" | "title" | "imageUrl" | "imageBannerUrl">) =>
  router.push({
    pathname: "/(root)/screens/stores/[id]",
    params: {
      id: store.id,
      title: store.title,
      ...(store.imageUrl ? { image: store.imageUrl } : {}),
      ...(store.imageBannerUrl ? { imageBanner: store.imageBannerUrl } : {}),
    },
  });

/** What this shop asks to deliver, in its own words when it has an offer. */
export function deliveryWords({ deliveryBadge, deliveryFeeFrom }: Pick<StoreItem, "deliveryBadge" | "deliveryFeeFrom">) {
  if (deliveryBadge) return deliveryBadge.replace(/^Free over/, "Free delivery over");
  if (typeof deliveryFeeFrom !== "number") return null;
  return deliveryFeeFrom > 0 ? `Delivery from ${formatPrice(deliveryFeeFrom)}` : "Free delivery";
}

/** Why a shop cannot serve someone now, or nothing when it can. */
export function closedWords({ isOnVacation, businessHours }: Pick<StoreItem, "isOnVacation" | "businessHours">) {
  if (isOnVacation) return "On vacation";
  const hours = computeStoreOpenStatus(businessHours);
  return hours && !hours.isOpen ? (formatNextOpenLabel(businessHours)?.replace(":00", "") ?? "Closed") : null;
}

type StoreCardProps = {
  store: StoreItem;
  width: number;
  /** Takes the place of the town when the list is sorted by it. */
  distance?: string | null;
  /** The cover's width over its height. A card as wide as the page takes a slimmer one. */
  ratio?: number;
};

/** A shop: its picture and mark, then its name, rating, place and delivery. */
const StoreCard = React.memo(function StoreCard({ store, width, distance, ratio = 2 }: StoreCardProps) {
  const { colors } = useTheme();
  const { title, verified, rating } = store;
  const closed = useMemo(() => closedWords(store), [store]);
  const place = distance ?? store.city ?? store.category;
  const delivery = deliveryWords(store);
  const rated = typeof rating === "number" && rating > 0;

  return (
    <Press
      sink={0.98}
      accessibilityLabel={[title, verified ? "verified" : null, closed, rated ? `rated ${rating.toFixed(1)}` : null, place, delivery].filter(Boolean).join(", ")}
      accessibilityHint="Opens the shop"
      style={[styles.shop, { width, borderColor: colors.line }]}
      onPress={() => openStore(store)}
    >
      <Media source={store.imageBanner ?? store.image} name={title} width={width} style={{ aspectRatio: ratio }}>
        {/* A closed shop steps back before a word is read. It still opens: people browse and plan. */}
        {closed ? (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}>
            <View style={[styles.closed, { backgroundColor: colors.surface }]}>
              <Txt variant="caption" weight="semibold" numberOfLines={1}>
                {closed}
              </Txt>
            </View>
          </View>
        ) : null}
        {store.logoImage ? (
          <Media source={store.logoImage} name={title} width={46} style={[styles.logo, { backgroundColor: colors.surface, borderColor: colors.surface }]} />
        ) : null}
      </Media>
      <View style={styles.words}>
        <View style={styles.nameRow}>
          <Txt variant="subheading" numberOfLines={1} style={styles.shrink}>
            {title}
          </Txt>
          {verified ? <Icon name="badge-check" size={14} color={colors.accentInk} strokeWidth={2.25} /> : null}
        </View>
        {rated || place ? (
          <View style={styles.about}>
            {rated ? (
              <View style={styles.rating}>
                <Icon name="star" size={12} color={colors.accent} filled />
                <Txt variant="small" weight="bold" tabular>
                  {rating.toFixed(1)}
                </Txt>
              </View>
            ) : null}
            {place ? (
              <Txt variant="small" color="muted" numberOfLines={1} style={styles.shrink}>
                {place}
              </Txt>
            ) : null}
          </View>
        ) : null}
        {delivery ? (
          <Txt variant="small" color="muted" numberOfLines={1}>
            {delivery}
          </Txt>
        ) : null}
      </View>
    </Press>
  );
});

const styles = StyleSheet.create({
  shop: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" },
  words: { gap: 2, padding: 12 },
  rating: { flexDirection: "row", alignItems: "center", gap: 3 },
  closed: { position: "absolute", bottom: 8, right: 8, maxWidth: "86%", borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4 },
  logo: { position: "absolute", left: 10, bottom: 10, width: 46, height: 46, borderWidth: 2, borderRadius: 23 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  shrink: { flexShrink: 1 },
  about: { flexDirection: "row", alignItems: "center", gap: 8 },
});

export default StoreCard;
