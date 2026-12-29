import { deliveryWords } from "@/components/cards/StoreCard";
import { Button, haptic, Icon, Press, RowGroup, ListRow, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { computeStoreOpenStatus, formatTimeLabel, getDayKey, getWeekScheduleRows } from "@/utils/storeHours";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { Linking, StyleSheet, View } from "react-native";

export const openStoreMap = ({ id, title }: Pick<StoreItem, "id" | "title">) =>
  router.push({ pathname: "/(root)/screens/stores/map", params: { storeId: id, title } });

/** What someone checks before buying here: what delivery costs, and where the shop is. */
export function StoreFacts({ store, servicesOnly }: { store: StoreItem; servicesOnly: boolean }) {
  // On a card the badge sits among other delivery words. Here it stands alone.
  const delivery = deliveryWords(store)?.replace(/^Free over/, "Free delivery over");
  const where = store.address || [store.city, store.region].filter(Boolean).join(", ");
  return (
    <RowGroup>
      {servicesOnly ? (
        <ListRow icon="shield-check" title="Payment held until the job is done" description="Book and pay through ODOS." />
      ) : (
        <ListRow icon="truck" title={delivery ?? "Delivery price shown at checkout"} description="What you buy here arrives as its own package." />
      )}
      {where ? <ListRow icon="map-pin" title={where} description="See it on the map" onPress={() => openStoreMap(store)} /> : null}
    </RowGroup>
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

/** The shop in its own words, when it opens, and where else it can be found. */
export function StoreAbout({ store }: { store: StoreItem }) {
  const { colors } = useTheme();
  const [week, setWeek] = useState(false);
  const { businessHours: hours } = store;
  const status = useMemo(() => computeStoreOpenStatus(hours), [hours]);
  const today = getDayKey(new Date());
  const closes = status?.isOpen ? formatTimeLabel(hours?.[today]?.close) : null;
  const links = LINKS.filter(({ key }) => isWebLink(store[key]));
  if (!store.description && !status && !links.length) return null;

  return (
    <View style={styles.about}>
      <Txt variant="heading">About {store.title}</Txt>
      {store.description ? <Txt color="muted">{store.description}</Txt> : null}
      {status && hours ? (
        <View style={[styles.hours, { borderColor: colors.line }]}>
          <Press
            sink={0.99}
            onPress={() => {
              haptic.tap();
              setWeek((open) => !open);
            }}
            accessibilityState={{ expanded: week }}
            style={styles.day}
          >
            <Icon name="clock" size={18} color={colors.muted} />
            <Txt variant="label" weight="semibold" style={styles.grow}>
              {status.isOpen ? (closes ? `Open until ${closes}` : "Open now") : "Closed now"}
            </Txt>
            <Icon name={week ? "chevron-up" : "chevron-down"} size={18} color={colors.muted} />
          </Press>
          {week ? (
            <View style={styles.week}>
              {getWeekScheduleRows(hours).map(({ key, day, hours: open }) => (
                <View key={key} style={styles.row}>
                  <Txt variant="small" weight={key === today ? "semibold" : "regular"} style={styles.grow}>
                    {day}
                  </Txt>
                  <Txt variant="small" color={key === today ? "foreground" : "muted"} tabular>
                    {open.replace(" – ", " to ")}
                  </Txt>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
      {links.length ? (
        <View style={styles.links}>
          {links.map(({ key, label }) => (
            <Button
              key={key}
              label={label}
              size="sm"
              variant="outline"
              accessibilityLabel={`${store.title} on ${label}`}
              onPress={() => void Linking.openURL(store[key]!)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  about: { gap: 14 },
  hours: { borderTopWidth: 1, borderBottomWidth: 1 },
  day: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52 },
  week: { gap: 8, paddingBottom: 14, paddingLeft: 30 },
  row: { flexDirection: "row", gap: 12 },
  grow: { flex: 1 },
  links: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
