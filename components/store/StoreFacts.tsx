import { Button, formatPrice, Icon, ListRow, Press, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { computeStoreOpenStatus, formatNextOpenLabel, formatTimeLabel, getDayKey, getWeekScheduleRows } from "@/utils/storeHours";
import { router } from "expo-router";
import React from "react";
import { Linking, StyleSheet, View } from "react-native";

const openStoreMap = ({ id, title }: Pick<StoreItem, "id" | "title">) =>
  router.push({ pathname: "/(root)/screens/stores/map", params: { storeId: id, title } });

function Fact({ icon, value, label, onPress }: { icon: IconName; value: string; label: string; onPress?: () => void }) {
  const { colors } = useTheme();
  const body = (
    <>
      <Icon name={icon} size={20} color={colors.foreground} />
      <View>
        <Txt variant="subheading" numberOfLines={2}>
          {value}
        </Txt>
        <Txt variant="caption" color="muted" numberOfLines={2}>
          {label}
        </Txt>
      </View>
    </>
  );
  const look = [styles.fact, { backgroundColor: colors.surfaceMuted }];
  return onPress ? (
    <Press onPress={onPress} accessibilityLabel={`${value}, ${label}`} style={look}>
      {body}
    </Press>
  ) : (
    <View style={look}>{body}</View>
  );
}

/** What someone checks before buying here: what delivery costs, when it is open, and where it is. */
export function StoreFacts({ store, servicesOnly, deliveryToYou }: { store: StoreItem; servicesOnly: boolean; deliveryToYou: number | null }) {
  const status = computeStoreOpenStatus(store.businessHours);
  const closes = status?.isOpen ? formatTimeLabel(store.businessHours?.[getDayKey(new Date())]?.close) : null;
  const where = store.city ?? store.region ?? (store.address ? "Address" : null);
  const from = deliveryToYou ?? store.deliveryFeeFrom;
  const price = typeof from === "number" ? (from > 0 ? formatPrice(from) : "Free") : null;
  const delivery = price
    ? { value: price, label: store.deliveryBadge && from ? store.deliveryBadge : deliveryToYou === null ? "Delivery from" : "Delivery to you from" }
    : { value: store.deliveryBadge ?? "By distance", label: "Delivery" };
  return (
    <View style={styles.facts}>
      {servicesOnly ? <Fact icon="shield-check" value="Held safely" label="Paid out when the job is done" /> : <Fact icon="motorbike" {...delivery} />}
      {status ? <Fact icon="clock" value={status.isOpen ? "Open" : "Closed"} label={closes ? `Until ${closes}` : status.isOpen ? "Now" : (formatNextOpenLabel(store.businessHours) ?? "Right now")} /> : null}
      {where ? <Fact icon="map-pin" value={where} label="See the map" onPress={() => openStoreMap(store)} /> : null}
    </View>
  );
}

const LINKS: { key: "whatsappUrl" | "instagramUrl" | "tiktokUrl" | "facebookUrl" | "twitterUrl" | "websiteUrl"; label: string }[] = [
  { key: "whatsappUrl", label: "WhatsApp" },
  { key: "instagramUrl", label: "Instagram" },
  { key: "tiktokUrl", label: "TikTok" },
  { key: "facebookUrl", label: "Facebook" },
  { key: "twitterUrl", label: "X" },
  { key: "websiteUrl", label: "Website" },
];

/** Only a web address opens. Anything else a shop typed there is left alone. */
const isWebLink = (value?: string) => /^https?:\/\//i.test(value ?? "");

/** The shop in its own words, when it opens, and every way to reach it. */
export function StoreAbout({ store }: { store: StoreItem }) {
  const { colors } = useTheme();
  const { businessHours: hours } = store;
  const today = getDayKey(new Date());
  const links = LINKS.filter(({ key }) => isWebLink(store[key]));
  const where = store.address || [store.city, store.region].filter(Boolean).join(", ");

  return (
    <View style={styles.about}>
      {store.description ? <Txt>{store.description}</Txt> : <Txt color="muted">This shop hasn’t written about itself yet. Ask them anything in chat.</Txt>}
      <View>
        {where ? <ListRow icon="map-pin" title={where} description="See it on the map" onPress={() => openStoreMap(store)} style={styles.row} /> : null}
        {store.phone ? <ListRow icon="phone" title={store.phone} description="Call" onPress={() => void Linking.openURL(`tel:${store.phone}`)} style={styles.row} /> : null}
        {store.email ? <ListRow icon="mail" title={store.email} description="Email" onPress={() => void Linking.openURL(`mailto:${store.email}`)} style={styles.row} /> : null}
      </View>
      {hours && computeStoreOpenStatus(hours) ? (
        <View style={[styles.week, { backgroundColor: colors.surfaceMuted }]}>
          <Txt variant="subheading" accessibilityRole="header">
            Opening hours
          </Txt>
          {getWeekScheduleRows(hours).map(({ key, day, hours: open }) => (
            <View key={key} style={styles.day}>
              <Txt variant="label" weight={key === today ? "bold" : "medium"} color={key === today ? "foreground" : "muted"} style={styles.grow}>
                {day}
              </Txt>
              <Txt variant="label" weight={key === today ? "bold" : "medium"} color={key === today ? "foreground" : "muted"} tabular>
                {open.replace(" – ", " to ")}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
      {links.length ? (
        <View style={styles.links}>
          {links.map(({ key, label }) => (
            <Button key={key} label={label} variant="outline" accessibilityLabel={`${store.title} on ${label}`} onPress={() => void Linking.openURL(store[key]!)} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  facts: { flexDirection: "row", gap: 8 },
  fact: { flex: 1, minWidth: 0, justifyContent: "space-between", gap: 12, borderRadius: radius.lg, borderCurve: "continuous", padding: 14 },
  about: { gap: 20 },
  row: { paddingHorizontal: 0 },
  week: { gap: 10, borderRadius: radius.xl, borderCurve: "continuous", padding: 20 },
  day: { flexDirection: "row", gap: 12 },
  grow: { flex: 1 },
  links: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
