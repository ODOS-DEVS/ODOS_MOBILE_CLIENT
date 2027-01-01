import { Icon, Media, Press, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ActivityItem } from "@/hooks/useActivityFeed";
import { noticeTone, type NoticeTone } from "@/utils/notificationRoutes";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";

const ICON: Record<NoticeTone, IconName> = {
  order: "package",
  money: "wallet",
  message: "message-circle",
  promo: "tag",
  stock: "package-x",
  account: "bell",
};

/** One notice. In orange until it is read. Tapping reads it, and opens what it is about when there is somewhere to go. */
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
  const icon = ICON[noticeTone(item.kind)];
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
          <Media source={{ uri: item.imageUrl }} name={item.title} width={44} style={[styles.tile, fresh ? null : styles.faded]} />
        ) : (
          <View style={[styles.tile, styles.centre, { backgroundColor: fresh ? colors.accentSoft : colors.surfaceMuted }]}>
            <Icon name={icon} size={20} color={fresh ? colors.accentInk : colors.muted} />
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
  row: { flexDirection: "row", gap: 12, paddingVertical: 10 },
  tile: { width: 44, height: 44, borderRadius: radius.md, borderCurve: "continuous" },
  centre: { alignItems: "center", justifyContent: "center" },
  faded: { opacity: 0.6 },
  dot: { position: "absolute", right: -3, top: -3, width: 13, height: 13, borderRadius: 7, borderWidth: 2 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  top: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, lineHeight: 20, letterSpacing: -0.2 },
  time: { lineHeight: 20 },
});
