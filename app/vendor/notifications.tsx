import { Button, EmptyState, Icon, IconButton, Press, RowSkeleton, Segmented, Txt, type IconName } from "@/components/ui";
import { SellerScreen, useSellerBottom } from "@/components/vendor/SellerScreen";
import { useTheme } from "@/context/ThemeContext";
import { useActivityFeed, type ActivityItem } from "@/hooks/useActivityFeed";
import { useResponsive } from "@/styles/responsive";
import { isSellerNotification } from "@/utils/sellerNotifications";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

/** The first that fits: what the notice is about, as a picture. */
const LOOKS: [words: RegExp, icon: IconName][] = [
  [/withdraw|payout|payment|wallet|commission|refund/, "banknote"],
  [/stock|inventory/, "boxes"],
  [/review/, "star"],
  [/voucher|campaign|flash/, "ticket"],
  [/order|deliver|return/, "shopping-bag"],
  [/product/, "package"],
];
const iconOf = (kind: string): IconName => LOOKS.find(([words]) => words.test(kind))?.[1] ?? "bell";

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
    <SellerScreen title="Notifications" actions={<IconButton icon="settings" label="Choose what ODOS tells you" onPress={() => router.push("/vendor/settings" as never)} />}>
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
                <View style={[styles.picture, { backgroundColor: item.isRead ? colors.surfaceMuted : colors.accentSoft }]}>
                  <Icon name={iconOf(item.kind)} size={18} color={item.isRead ? colors.muted : colors.accentInk} />
                </View>
                <View style={styles.words}>
                  <Txt variant="label" weight={item.isRead ? "medium" : "bold"}>{item.title}</Txt>
                  <Txt variant="small" color={item.isRead ? "muted" : "foreground"}>
                    {item.body}
                  </Txt>
                  <Txt variant="caption" color="muted">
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
  head: { gap: 8, paddingTop: 4 },
  day: { marginTop: 14, marginBottom: 4 },
  picture: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  mark: { alignSelf: "flex-end", marginRight: -12 },
  row: { flexDirection: "row", gap: 12, paddingVertical: 10 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
});
