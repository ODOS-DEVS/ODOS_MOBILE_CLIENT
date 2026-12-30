import { Icon, Media, Press, Txt, type IconName } from "@/components/ui";
import { cloth, radius, type ClothName } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ActivityItem } from "@/hooks/useActivityFeed";
import { noticeTone, type NoticeTone } from "@/utils/notificationRoutes";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

const LOOK: Record<NoticeTone, { icon: IconName; on: ClothName }> = {
  order: { icon: "package", on: "sky" },
  money: { icon: "wallet", on: "leaf" },
  message: { icon: "message-circle", on: "indigo" },
  promo: { icon: "tag", on: "maize" },
  stock: { icon: "package-x", on: "rose" },
  account: { icon: "bell", on: "night" },
};

/** One notice. In colour until it is read. Tapping reads it, and opens what it is about when there is somewhere to go. */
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
  const { icon, on } = LOOK[noticeTone(item.kind)];
  const fresh = !item.isRead;
  return (
    <Press
      onPress={() => onOpen(item)}
      sink={0.99}
      accessibilityLabel={`${fresh ? "Unread. " : ""}${item.title}. ${item.body}. ${item.relativeTime}`}
      accessibilityHint={item.href ? item.actionLabel : undefined}
      style={[styles.row, { paddingHorizontal: inset }]}
    >
      <View>
        {item.imageUrl ? (
          <Media source={{ uri: item.imageUrl }} name={item.title} width={56} style={[styles.tile, fresh ? null : styles.faded]} />
        ) : (
          <View style={[styles.tile, styles.centre, { backgroundColor: fresh ? cloth[on].fill : colors.surfaceMuted }]}>
            <Icon name={icon} size={24} color={fresh ? cloth[on].ink : colors.muted} />
          </View>
        )}
        {fresh ? <View style={[styles.dot, { backgroundColor: colors.accent, borderColor: colors.background }]} /> : null}
      </View>
      <View style={styles.words}>
        <View style={styles.top}>
          <Txt weight={fresh ? "bold" : "medium"} color={fresh ? "foreground" : "muted"} style={styles.title}>
            {item.title}
          </Txt>
          <Txt variant="caption" color="muted" style={styles.time}>
            {item.relativeTime}
          </Txt>
        </View>
        <Txt variant="label" weight="regular" color="muted" numberOfLines={fresh ? 4 : 2}>
          {item.body}
        </Txt>
      </View>
    </Press>
  );
});

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 14, paddingVertical: 10 },
  tile: { width: 56, height: 56, borderRadius: radius.md, borderCurve: "continuous" },
  centre: { alignItems: "center", justifyContent: "center" },
  faded: { opacity: 0.6 },
  dot: { position: "absolute", right: -5, top: -5, width: 18, height: 18, borderRadius: 9, borderWidth: 3 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, lineHeight: 20, letterSpacing: -0.2 },
  time: { lineHeight: 20 },
});
