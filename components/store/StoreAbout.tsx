import { openStoreMap } from "@/components/store/StorefrontExperience";
import { Button, Icon, ListRow, RowGroup, SectionHeader, Txt, type ListRowProps } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { StoreItem } from "@/hooks/useCommerce";
import { computeStoreOpenStatus, getDayKey, getWeekScheduleRows } from "@/utils/storeHours";
import { mailHref, phoneHref } from "@/utils/contactLinks";
import React from "react";
import { Linking, StyleSheet, View } from "react-native";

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
export function StoreAbout({ store, delivery }: { store: StoreItem; /** What bringing something here costs. Left out for a shop that only does services. */ delivery?: React.ReactNode }) {
  const { colors } = useTheme();
  const { businessHours: hours } = store;
  const today = getDayKey(new Date());
  const links = LINKS.filter(({ key }) => isWebLink(store[key]));
  const where = store.address || [store.city, store.region].filter(Boolean).join(", ");

  const rows: ListRowProps[] = [
    ...(where ? [{ icon: "map-pin" as const, title: where, description: "See it on the map", onPress: () => openStoreMap(store) }] : []),
    ...(store.phone ? [{ icon: "phone" as const, title: store.phone, description: "Call", onPress: () => void Linking.openURL(phoneHref(store.phone!)) }] : []),
    ...(store.email ? [{ icon: "mail" as const, title: store.email, description: "Email", onPress: () => void Linking.openURL(mailHref(store.email!)) }] : []),
  ];

  return (
    <View style={styles.about}>
      {store.description ? <Txt>{store.description}</Txt> : <Txt color="muted">This shop hasn’t written about itself yet. Ask them anything in chat.</Txt>}
      {store.verified ? (
        <View style={[styles.checked, { backgroundColor: colors.surfaceMuted }]}>
          <Icon name="badge-check" size={20} color={colors.accentInk} />
          <Txt variant="label" weight="medium" style={styles.grow}>
            ODOS has checked this shop’s papers.
          </Txt>
        </View>
      ) : null}
      {delivery}
      {rows.length ? (
        <RowGroup>
          {rows.map((row, index) => (
            <ListRow key={row.description} {...row} divider={index < rows.length - 1} />
          ))}
        </RowGroup>
      ) : null}
      {hours && computeStoreOpenStatus(hours) ? (
        <View style={styles.week}>
          <SectionHeader title="Opening hours" style={styles.heading} />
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
  about: { gap: 20 },
  checked: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.md, padding: 12 },
  week: { gap: 8 },
  heading: { marginBottom: 4 },
  day: { flexDirection: "row", gap: 12 },
  grow: { flex: 1 },
  links: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
