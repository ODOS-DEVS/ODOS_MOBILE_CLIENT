import { Button, EmptyState, IconButton, Press, RowSkeleton, Segmented, Txt } from "@/components/ui";
import { SellerScreen, useSellerBottom } from "@/components/vendor/SellerScreen";
import { useTheme } from "@/context/ThemeContext";
import { useActivityFeed, type ActivityItem } from "@/hooks/useActivityFeed";
import { useResponsive } from "@/styles/responsive";
import { isSellerNotification } from "@/utils/sellerNotifications";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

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
          mine.length ? (
            <View style={[styles.head, { paddingHorizontal: horizontalPadding }]}>
              <Segmented
                options={[
                  { value: "all", label: "All" },
                  { value: "unread", label: unread.length ? `Unread (${unread.length})` : "Unread" },
                ]}
                value={show}
                onChange={setShow}
              />
              {unread.length ? <Button label="Mark all read" size="sm" variant="ghost" loading={marking} onPress={() => void markAll()} style={styles.mark} /> : null}
            </View>
          ) : undefined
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
        renderItem={({ item }) => (
          <Press
            onPress={() => open(item)}
            sink={0.99}
            accessibilityLabel={`${item.isRead ? "" : "Unread. "}${item.title}. ${item.body}. ${item.relativeTime}`}
            style={[styles.row, { paddingHorizontal: horizontalPadding, borderBottomColor: colors.line, backgroundColor: item.isRead ? undefined : colors.surfaceMuted }]}
          >
            <View style={styles.words}>
              <Txt weight={item.isRead ? "medium" : "semibold"}>{item.title}</Txt>
              <Txt variant="label" weight="regular" color={item.isRead ? "muted" : "foreground"}>
                {item.body}
              </Txt>
              <Txt variant="small" color="muted">
                {item.relativeTime}
              </Txt>
            </View>
            {item.isRead ? null : <View style={[styles.dot, { backgroundColor: colors.accent }]} />}
          </Press>
        )}
      />
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 6, paddingTop: 8, paddingBottom: 10 },
  mark: { alignSelf: "flex-end", marginRight: -12 },
  row: { flexDirection: "row", gap: 12, paddingVertical: 14, borderBottomWidth: 1 },
  words: { flex: 1, minWidth: 0, gap: 3 },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 7 },
});
