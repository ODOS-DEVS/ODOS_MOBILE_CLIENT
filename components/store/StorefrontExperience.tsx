import { closedWords, deliveryWords } from "@/components/cards/StoreCard";
import { coverHeight, PlaceCard, type Figure } from "@/components/store/PlaceCard";
import { Button, formatPrice, IconButton, Media, Notice } from "@/components/ui";
import type { StoreItem } from "@/hooks/useCommerce";
import { useSaveStore } from "@/hooks/useSavedStores";
import { computeStoreOpenStatus, formatTimeLabel, getDayKey } from "@/utils/storeHours";
import { router } from "expo-router";
import { phoneHref } from "@/utils/contactLinks";
import React from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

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
  const { top } = useSafeAreaInsets();
  const { isSaved, isSaving, toggle } = useSaveStore(store);
  const hours = hoursWords(store);
  const from = deliveryToYou ?? store.deliveryFeeFrom;
  const delivers = loaded && !store.isOnVacation && offer?.side !== "services";
  const figures: Figure[] = [
    ...(typeof store.rating === "number" && store.rating > 0
      ? [{ icon: "star" as const, value: store.rating.toFixed(1), label: "Rating", onPress: () => onGo(hasReviews ? "reviews" : "about") }]
      : []),
    ...(offer ? [{ value: offer.count, label: offer.label, onPress: () => onGo(offer.side) }] : []),
    ...(delivers
      ? [
          {
            value: typeof from !== "number" ? "By distance" : from <= 0 ? "Free" : `${formatPrice(from)}+`,
            label: "Delivery",
            onPress: () => onGo("about"),
          },
        ]
      : []),
  ];

  return (
    <View>
      <Media source={store.imageBanner ?? store.image} name={store.title} width={width} style={{ width, height: coverHeight(width, top) }} />
      <PlaceCard
        title={store.title}
        logo={store.logoImage ?? store.image}
        verified={store.verified}
        about={[store.category, store.city ?? store.region].filter(Boolean).join(", ")}
        onAbout={() => openStoreMap(store)}
        hours={hours}
        isOpen={Boolean(hours) && !closedWords(store)}
        figures={loaded ? figures : null}
        badge={delivers && from !== 0 ? (store.deliveryBadge ? deliveryWords(store) : null) : null}
        inset={inset}
      />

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
          <IconButton icon="phone" variant="soft" size={46} label={`Call ${store.title}`} onPress={() => void Linking.openURL(phoneHref(store.phone!))} style={styles.call} />
        ) : null}
      </View>
      {store.isOnVacation ? (
        <Notice message={store.vacationMessage || "This shop is not taking orders. Save it to find it again when it is back."} style={{ marginHorizontal: inset, marginTop: 14 }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  action: { flex: 1, minWidth: 0, paddingHorizontal: 10 },
  actions: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 12 },
  call: { borderRadius: 12 },
});
