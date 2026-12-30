import { closedWords } from "@/components/cards/StoreCard";
import SearchField from "@/components/search/SearchField";
import { Button, formatPrice, Icon, IconButton, Media, Notice, Press, Rating, ScreenHeader, Skeleton, Txt, type IconName } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { useSaveStore } from "@/hooks/useSavedStores";
import { computeStoreOpenStatus, formatTimeLabel, getDayKey } from "@/utils/storeHours";
import { router } from "expo-router";
import React from "react";
import { Linking, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const COVER = 2.4;
const LOGO = 68;

export const openStoreMap = ({ id, title }: Pick<StoreItem, "id" | "title">) =>
  router.push({ pathname: "/(root)/screens/stores/map", params: { storeId: id, title } });

/** Back, a search of this shop alone, and share. Without products to search it is a plain header. */
export function StoreBar({ title, onBack, onSearch, onShare }: { title: string; onBack: () => void; onSearch?: () => void; onShare: () => void }) {
  const { top } = useSafeAreaInsets();
  const share = <IconButton icon="share" label="Share this shop" onPress={onShare} />;
  if (!onSearch) return <ScreenHeader title={title} onBack={onBack} actions={share} />;
  return (
    <View style={[styles.bar, { paddingTop: top + 4 }]}>
      <IconButton icon="arrow-left" label="Back" onPress={onBack} />
      <View style={styles.grow}>
        <SearchField embedded placeholder={`Search ${title}`} onPress={onSearch} />
      </View>
      {share}
    </View>
  );
}

/** When the shop can serve someone, in a few words. Nothing when it keeps no hours. */
function hoursWords(store: StoreItem) {
  const closed = closedWords(store);
  if (closed) return closed;
  if (!computeStoreOpenStatus(store.businessHours)) return null;
  const closes = formatTimeLabel(store.businessHours?.[getDayKey(new Date())]?.close);
  return closes ? `Open until ${closes.replace(":00", "")}` : "Open now";
}

/** What delivery costs, with the shop's own offer after it. */
function costOfDelivery({ deliveryFeeFrom, deliveryBadge }: StoreItem, toYou: number | null) {
  const from = toYou ?? deliveryFeeFrom;
  if (typeof from !== "number") return deliveryBadge ?? "Delivery is priced by distance";
  if (from <= 0) return "Free delivery";
  return [`Delivery ${toYou === null ? "" : "to you "}from ${formatPrice(from)}`, deliveryBadge].filter(Boolean).join(". ");
}

function Fact({ icon, children }: { icon: IconName; children: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.fact}>
      <Icon name={icon} size={14} color={colors.muted} />
      <Txt variant="small" style={styles.shrink}>
        {children}
      </Txt>
    </View>
  );
}

/** The top of a shop's page: cover, mark and name, what to know before buying, then save and message. */
export function StoreTop({
  store,
  loaded,
  servicesOnly,
  deliveryToYou,
  inset,
  width,
  onChat,
}: {
  store: StoreItem;
  /** False while only what the card knew is here. */
  loaded: boolean;
  servicesOnly: boolean;
  deliveryToYou: number | null;
  inset: number;
  width: number;
  onChat: () => void;
}) {
  const { colors } = useTheme();
  const { isSaved, isSaving, toggle } = useSaveStore(store);
  const place = store.city ?? store.region ?? (store.address ? "See the map" : null);
  const hours = hoursWords(store);

  return (
    <View>
      <Media source={store.imageBanner ?? store.image} name={store.title} width={width} style={styles.cover} />
      <View style={[styles.head, { paddingHorizontal: inset }]}>
        <Media source={store.logoImage ?? store.image} name={store.title} width={LOGO} style={[styles.logo, { borderColor: colors.background }]} />
        <View style={styles.name} accessible accessibilityRole="header" accessibilityLabel={`${store.title}${store.verified ? ", checked by ODOS" : ""}`}>
          <Txt variant="heading" accessibilityRole="none" numberOfLines={2} style={styles.shrink}>
            {store.title}
          </Txt>
          {store.verified ? <Icon name="badge-check" size={17} color={colors.accentInk} strokeWidth={2.25} /> : null}
        </View>
      </View>

      <View style={[styles.facts, { paddingHorizontal: inset }]}>
        <View style={styles.line}>
          {typeof store.rating === "number" && store.rating > 0 ? <Rating value={store.rating} /> : null}
          {place ? (
            <Press onPress={() => openStoreMap(store)} hitSlop={12} accessibilityRole="link" accessibilityLabel={`${place}. See it on the map`}>
              <Fact icon="map-pin">{place}</Fact>
            </Press>
          ) : null}
          {hours ? <Fact icon="clock">{hours}</Fact> : null}
        </View>
        {!loaded ? null : servicesOnly ? (
          <Fact icon="shield-check">Your payment is held safely until the job is done</Fact>
        ) : store.isOnVacation ? null : (
          <Fact icon="motorbike">{costOfDelivery(store, deliveryToYou)}</Fact>
        )}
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
export function StoreWaiting({ inset, onBack }: { inset: number; onBack: () => void }) {
  const { colors } = useTheme();
  return (
    <View accessibilityLabel="Loading the shop" style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader onBack={onBack} />
      <Skeleton round={0} style={{ aspectRatio: COVER }} />
      <View style={[styles.waiting, { paddingHorizontal: inset }]}>
        <Skeleton width="60%" height={20} />
        <Skeleton width="80%" height={14} />
        <Skeleton height={46} round={12} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  grow: { flex: 1, minWidth: 0 },
  shrink: { flexShrink: 1 },
  bar: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 8, paddingBottom: 8 },
  cover: { width: "100%", aspectRatio: COVER },
  // The mark sits partly over the cover. The name starts below it and grows down.
  head: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginTop: -LOGO * 0.36 },
  logo: { width: LOGO, height: LOGO, borderRadius: LOGO / 2, borderWidth: 3 },
  name: { flex: 1, minWidth: 0, minHeight: LOGO * 0.64, flexDirection: "row", alignItems: "center", gap: 5, marginTop: LOGO * 0.36, paddingTop: 6 },
  facts: { gap: 5, marginTop: 10 },
  line: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 14, rowGap: 5 },
  fact: { flexDirection: "row", alignItems: "center", gap: 5 },
  action: { flex: 1, minWidth: 0, paddingHorizontal: 10 },
  actions: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 14 },
  call: { borderRadius: 12 },
  waiting: { gap: 12, marginTop: 20 },
});
