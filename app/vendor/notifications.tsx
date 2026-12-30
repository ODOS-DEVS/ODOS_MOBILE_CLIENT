import { Button, EmptyState, Icon, IconButton, Press, RowSkeleton, Segmented, Txt, type IconName } from "@/components/ui";
import { SellerScreen, useSellerBottom } from "@/components/vendor/SellerScreen";
import { cloth, type ClothName } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useActivityFeed, type ActivityItem } from "@/hooks/useActivityFeed";
import { useResponsive } from "@/styles/responsive";
import { isSellerNotification } from "@/utils/sellerNotifications";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

/** The first that fits: what the notice is about, as a picture. */
const LOOKS: [words: RegExp, icon: IconName, tone: ClothName][] = [
  [/withdraw|payout|payment|wallet|commission|refund/, "banknote", "leaf"],
  [/stock|inventory/, "boxes", "rose"],
  [/review/, "star", "maize"],
  [/voucher|campaign|flash/, "ticket", "rose"],
  [/order|deliver|return/, "shopping-bag", "sky"],
  [/product/, "package", "sky"],
];
const lookOf = (kind: string) => LOOKS.find(([words]) => words.test(kind)) ?? ([/./, "bell", "maize"] as const);

/** "Today", "Yesterday" or "Earlier": where a notice sits in the list. */
function dayOf(iso: string) {
  const midnight = new Date().setHours(0, 0, 0, 0);
  const at = Date.parse(iso);
  return at >= midnight ? "Today" : at >= midnight - 86_400_000 ? "Yesterday" : "Earlier";
}

/** Orders, payouts, stock and reviews: everything ODOS has told this shop. */
export default function VendorNotificationsScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const bottom = useSellerBottom();
  const feed = useActivityFeed();
  const { hasMoreActivity, isLoadingMore, loadMoreActivity, markAsRead, refreshActivity } = feed;
  const [show, setShow] = useState<"all" | "unread">("all");
  const [marking, setMarking] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refreshActivity({ silent: true });
    }, [refreshActivity]),
  );

  const mine = feed.items.filter(isSellerNotification);
  const unread = mine.filter((item) => !item.isRead);
  const rows = show === "unread" ? unread : mine;
  // Shopping notices share this feed, so a page of it may hold few of the shop's.
  const searching = feed.hasLoadedOnce && rows.length < 8 && hasMoreActivity;
  useEffect(() => {
    if (searching && !isLoadingMore) void loadMoreActivity();
  }, [isLoadingMore, loadMoreActivity, searching]);

  const open = (item: ActivityItem) => {
    if (!item.isRead) void markAsRead([item.id]);
    if (item.href) router.push(item.href as never);
  };
  const markAll = async () => {
    setMarking(true);
    await markAsRead(unread.map((item) => item.id));
    setMarking(false);
  };

  return (
    <SellerScreen actions={<IconButton icon="settings" variant="soft" label="Choose what ODOS tells you" onPress={() => router.push("/vendor/settings" as never)} />}>
      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: bottom }}
        refreshControl={<RefreshControl refreshing={feed.isPullRefreshing} onRefresh={feed.pullToRefresh} tintColor={colors.muted} colors={[colors.accent]} />}
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (hasMoreActivity && !isLoadingMore) void loadMoreActivity();
        }}
        ListHeaderComponent={
            <View style={[styles.head, { paddingHorizontal: horizontalPadding }]}>
              <Txt variant="title">Notifications</Txt>
              {mine.length ? (
              <Segmented
                options={[
                  { value: "all", label: "All" },
                  { value: "unread", label: "Unread", count: unread.length },
                ]}
                value={show}
                onChange={setShow}
              />
              ) : null}
              {unread.length ? <Button label="Mark all read" size="sm" variant="ghost" loading={marking} onPress={() => void markAll()} style={styles.mark} /> : null}
            </View>
        }
        ListEmptyComponent={
          feed.isInitialLoading || searching ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : (
            <EmptyState
              icon="bell"
              title={show === "unread" ? "Nothing unread" : "No seller notifications yet"}
              message={show === "unread" ? "You’re all caught up." : "Order, payout and stock alerts for your store will appear here."}
            />
          )
        }
        ListFooterComponent={
          isLoadingMore && rows.length ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <RowSkeleton />
            </View>
          ) : undefined
        }
        renderItem={({ item, index }) => {
          const [, icon, tone] = lookOf(item.kind);
          const day = dayOf(item.occurredAt);
          const first = index === 0 || dayOf(rows[index - 1].occurredAt) !== day;
          return (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              {first ? (
                <Txt variant="subheading" accessibilityRole="header" style={styles.day}>
                  {day}
                </Txt>
              ) : null}
              <Press onPress={() => open(item)} sink={0.99} accessibilityLabel={`${item.isRead ? "" : "Unread. "}${item.title}. ${item.body}. ${item.relativeTime}`} style={styles.row}>
                <View style={[styles.picture, { backgroundColor: item.isRead ? colors.surfaceMuted : cloth[tone].fill }]}>
                  <Icon name={icon} size={20} color={item.isRead ? colors.muted : cloth[tone].ink} />
                </View>
                <View style={styles.words}>
                  <Txt weight={item.isRead ? "medium" : "bold"}>{item.title}</Txt>
                  <Txt variant="label" weight="regular" color={item.isRead ? "muted" : "foreground"}>
                    {item.body}
                  </Txt>
                  <Txt variant="small" color="muted">
                    {item.relativeTime}
                  </Txt>
                </View>
                {item.isRead ? null : <View style={[styles.dot, { backgroundColor: colors.accent }]} />}
              </Press>
            </View>
          );
        }}
      />
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 12, paddingTop: 8, paddingBottom: 6 },
  day: { marginTop: 14, marginBottom: 4 },
  picture: { width: 46, height: 46, borderRadius: 23, alignItems: "center", justifyContent: "center" },
  mark: { alignSelf: "flex-end", marginRight: -12 },
  row: { flexDirection: "row", gap: 14, paddingVertical: 12 },
  words: { flex: 1, minWidth: 0, gap: 3 },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
});
