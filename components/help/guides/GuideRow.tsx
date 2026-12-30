import { Icon, Press, Txt } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import type { Guide } from "@/constants/resourceGuides";
import { useTheme } from "@/context/ThemeContext";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export const openGuide = (slug: string) => router.push(`/(root)/screens/resources/${slug}` as Href);

/** A walkthrough that ships with the app, ticked once it has been read. */
export function GuideRow({ guide, isRead, hasVideo = false }: { guide: Guide; isRead: boolean; hasVideo?: boolean }) {
  const { colors } = useTheme();
  const { fill, ink } = clothFor(guide.slug);
  const time = `${guide.minutes} min read`;
  return (
    <Press
      sink={0.99}
      accessibilityRole="link"
      accessibilityLabel={[guide.title, time, hasVideo ? "Has a video" : null, isRead ? "Read" : null].filter(Boolean).join(", ")}
      onPress={() => openGuide(guide.slug)}
      style={styles.row}
    >
      <View style={[styles.mark, { backgroundColor: isRead ? colors.successSoft : fill }]}>
        <Icon name={isRead ? "check" : guide.icon} size={24} strokeWidth={2.2} color={isRead ? colors.success : ink} />
      </View>
      <View style={styles.words}>
        <Txt weight="semibold">{guide.title}</Txt>
        <View style={styles.facts}>
          <Txt variant="small" color="muted">
            {time}
          </Txt>
          {hasVideo ? (
            <Txt variant="small" color="muted">
              Has a video
            </Txt>
          ) : null}
        </View>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 68, paddingVertical: 12 },
  mark: { width: 56, height: 56, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 3 },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 12 },
});
