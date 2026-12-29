import { Icon, Media, Press, Skeleton, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ResourceKind, ResourceSummary } from "@/types/resources";
import { clockDuration, KIND_COPY, timeLabel } from "@/utils/resources/format";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";
import { KIND_ICON, resourceImage } from "./look";

export const openResource = (slug: string) => router.push(`/(root)/screens/resources/${encodeURIComponent(slug)}` as Href);

/** The format's mark. A guide with no picture shows this, never a stand-in photo. */
export function KindMark({ kind, size = 40 }: { kind: ResourceKind; size?: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.mark, { width: size, height: size, backgroundColor: colors.surfaceMuted }]}>
      <Icon name={KIND_ICON[kind]} size={size * 0.45} color={colors.foreground} />
    </View>
  );
}

/** One guide in a list: its format, what it answers and how long it takes. */
export function ResourceRow({
  resource,
  date,
  showSummary = false,
  divider = true,
}: {
  resource: ResourceSummary;
  /** Written under the title instead of the reading time. */
  date?: string | null;
  showSummary?: boolean;
  divider?: boolean;
}) {
  const { colors } = useTheme();
  const image = resourceImage(resource);
  const clock = resource.kind === "video" ? clockDuration(resource.durationSeconds) : null;
  const time = date ?? timeLabel(resource);
  const kind = KIND_COPY[resource.kind].label;
  return (
    <Press
      sink={0.99}
      accessibilityRole="link"
      accessibilityLabel={[resource.title, kind, time, resource.isMembersOnly ? "Members only" : null].filter(Boolean).join(", ")}
      onPress={() => openResource(resource.slug)}
      style={[styles.row, divider ? { borderBottomWidth: 1, borderBottomColor: colors.line } : null]}
    >
      {image ? <Media source={image} name={resource.title} style={styles.photo} /> : <KindMark kind={resource.kind} />}
      <View style={styles.words}>
        <Txt weight="medium">{resource.title}</Txt>
        {showSummary && resource.summary ? (
          <Txt variant="small" color="muted" numberOfLines={2}>
            {resource.summary}
          </Txt>
        ) : null}
        <View style={styles.facts}>
          <Txt variant="small" color="muted">
            {kind}
          </Txt>
          {time || clock ? (
            <Txt variant="small" color="muted" tabular>
              {clock ?? time}
            </Txt>
          ) : null}
          {resource.isMembersOnly ? <Icon name="lock" size={13} color={colors.muted} /> : null}
        </View>
      </View>
      <Icon name="chevron-right" size={18} color={colors.muted} />
    </Press>
  );
}

export function ResourceRowsLoading({ rows = 5 }: { rows?: number }) {
  return (
    <View accessible accessibilityLabel="Loading">
      {Array.from({ length: rows }, (_, index) => (
        <View key={index} style={styles.row}>
          <Skeleton width={40} height={40} />
          <View style={styles.words}>
            <Skeleton width="80%" height={16} />
            <Skeleton width="40%" height={13} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 68, paddingVertical: 12 },
  mark: { borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  photo: { width: 72, aspectRatio: 4 / 3, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 3 },
  facts: { flexDirection: "row", alignItems: "center", flexWrap: "wrap", columnGap: 12 },
});
