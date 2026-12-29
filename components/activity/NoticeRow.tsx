import { Icon, Media, Press, Txt, type IconName } from "@/components/ui";
import type { ThemeColors } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ActivityItem } from "@/hooks/useActivityFeed";
import { noticeTone, type NoticeTone } from "@/utils/notificationRoutes";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

const LOOK: Record<NoticeTone, { icon: IconName; ink: keyof ThemeColors; fill: keyof ThemeColors }> = {
  order: { icon: "package", ink: "accent", fill: "accentSoft" },
  money: { icon: "wallet", ink: "success", fill: "successSoft" },
  message: { icon: "message-square", ink: "foreground", fill: "surfaceMuted" },
  promo: { icon: "tag", ink: "warning", fill: "warningSoft" },
  stock: { icon: "package-x", ink: "danger", fill: "dangerSoft" },
  account: { icon: "bell", ink: "accent", fill: "accentSoft" },
};

/** One notice. Tapping reads it, and opens what it is about when there is somewhere to go. */
export const NoticeRow = memo(function NoticeRow({
  item,
  inset,
  onOpen,
}: {
  item: ActivityItem;
  inset: number;
  onOpen: (item: ActivityItem) => void;
}) {
  const { colors } = useTheme();
  const look = LOOK[noticeTone(item.kind)];
  return (
    <Press
      onPress={() => onOpen(item)}
      sink={0.99}
      accessibilityLabel={`${item.isRead ? "" : "Unread. "}${item.title}. ${item.body}. ${item.relativeTime}`}
      accessibilityHint={item.href ? item.actionLabel : undefined}
      style={[
        styles.row,
        { paddingHorizontal: inset, borderBottomColor: colors.line, backgroundColor: item.isRead ? undefined : colors.surface },
      ]}
    >
      {item.imageUrl ? (
        <Media source={{ uri: item.imageUrl }} name={item.title} style={styles.photo} />
      ) : (
        <View style={[styles.icon, { backgroundColor: colors[look.fill] as string }]}>
          <Icon name={look.icon} size={20} color={colors[look.ink] as string} />
        </View>
      )}
      <View style={styles.words}>
        <View style={styles.top}>
          <Txt weight={item.isRead ? "medium" : "semibold"} style={styles.title}>
            {item.title}
          </Txt>
          {item.isRead ? null : <View style={[styles.dot, { backgroundColor: colors.accent }]} />}
        </View>
        <Txt variant="label" weight="regular" color="muted">
          {item.body}
        </Txt>
        <Txt variant="small" color="muted">
          {item.relativeTime}
        </Txt>
      </View>
    </Press>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 16, borderBottomWidth: StyleSheet.hairlineWidth },
  icon: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  photo: { width: 44, height: 44, borderRadius: 8 },
  words: { flex: 1, minWidth: 0, gap: 4 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  title: { flex: 1 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
});
