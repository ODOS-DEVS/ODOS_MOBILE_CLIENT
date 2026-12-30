import { Awning } from "@/components/brand/Awning";
import { Icon } from "@/components/ui/Icon";
import { formatPrice } from "@/components/ui/formatMoney";
import { Media } from "@/components/ui/Media";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import { clothFor, radius } from "@/constants/theme";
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
  if (deliveryBadge) return deliveryBadge;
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
};

/** A shop front: the awning in its own cloth over its picture, then its name on the same cloth. */
const StoreCard = React.memo(function StoreCard({ store, width, distance }: StoreCardProps) {
  const { colors } = useTheme();
  const { title, verified, rating } = store;
  const { fill, ink } = clothFor(store.id);
  const closed = useMemo(() => closedWords(store), [store]);
  const place = distance ?? store.city ?? store.category;
  const delivery = deliveryWords(store);
  const rated = typeof rating === "number" && rating > 0;

  return (
    <Press
      sink={0.98}
      accessibilityLabel={[title, verified ? "verified" : null, closed, place, delivery].filter(Boolean).join(", ")}
      accessibilityHint="Opens the store"
      style={[styles.shop, { width, backgroundColor: fill }]}
      onPress={() => openStore(store)}
    >
      <Media source={store.imageBanner ?? store.image} name={title} width={width} style={styles.cover}>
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
        <View style={styles.awning}>
          <Awning width={width} fill={fill} />
        </View>
        {store.logoImage ? (
          <Media source={store.logoImage} name={title} width={40} style={[styles.logo, { backgroundColor: colors.surface, borderColor: colors.surface }]} />
        ) : null}
      </Media>
      <View style={styles.words}>
      <View style={styles.nameRow}>
        <Txt weight="extrabold" numberOfLines={1} style={[styles.shrink, styles.name, { color: ink }]}>
          {title}
        </Txt>
        {verified ? <Icon name="badge-check" size={17} color={ink} strokeWidth={2.25} /> : null}
      </View>
      {rated || place ? (
        <View style={styles.about}>
          {rated ? (
            <View style={styles.rating}>
              <Icon name="star" size={13} color={ink} filled />
              <Txt variant="small" weight="bold" tabular style={{ color: ink }}>
                {rating.toFixed(1)}
              </Txt>
            </View>
          ) : null}
          {place ? (
            <Txt variant="small" weight="medium" numberOfLines={1} style={[styles.shrink, { color: ink }]}>
              {place}
            </Txt>
          ) : null}
        </View>
      ) : null}
      {delivery ? (
        <Txt variant="small" weight="medium" numberOfLines={1} style={{ color: ink }}>
          {delivery}
        </Txt>
      ) : null}
      </View>
    </Press>
  );
});

const styles = StyleSheet.create({
  shop: { borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden" },
  cover: { aspectRatio: 16 / 11 },
  awning: { position: "absolute", top: 0, left: 0 },
  words: { gap: 2, padding: 14, paddingTop: 12 },
  name: { fontSize: 17, lineHeight: 22, letterSpacing: -0.4 },
  rating: { flexDirection: "row", alignItems: "center", gap: 3 },
  closed: { position: "absolute", bottom: 8, right: 8, maxWidth: "86%", borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 4 },
  logo: { position: "absolute", left: 12, bottom: 10, width: 48, height: 48, borderWidth: 3, borderRadius: 24 },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  shrink: { flexShrink: 1 },
  about: { flexDirection: "row", alignItems: "center", gap: 8 },
});

export default StoreCard;
