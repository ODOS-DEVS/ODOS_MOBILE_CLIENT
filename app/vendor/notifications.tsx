import { NoticeRow } from "@/components/activity/NoticeRow";
import { Button, Chip, EmptyState, ErrorState, IconButton, RowSkeleton, Txt } from "@/components/ui";
import { SellerScreen, useSellerBottom } from "@/components/vendor/SellerScreen";
import { useTheme } from "@/context/ThemeContext";
import { useActivityFeed, type ActivityItem } from "@/hooks/useActivityFeed";
import { useResponsive } from "@/styles/responsive";
import { isSellerNotification } from "@/utils/sellerNotifications";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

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
  const searching = feed.hasLoadedOnce && rows.length < 8 && hasMoreActivity && !feed.failed;
  useEffect(() => {
    if (searching && !isLoadingMore) void loadMoreActivity();
  }, [isLoadingMore, loadMoreActivity, searching]);

  const open = useCallback(
    (item: ActivityItem) => {
      if (!item.isRead) void markAsRead([item.id]);
      if (item.href) router.push(item.href as never);
    },
    [markAsRead],
  );
  const markAll = async () => {
    setMarking(true);
    await markAsRead(unread.map((item) => item.id));
    setMarking(false);
  };

  return (
    <SellerScreen
      title="Notifications"
      subtitle={mine.length ? (unread.length ? `${unread.length} new` : "All read") : undefined}
      actions={<IconButton icon="settings" label="Choose what ODOS tells you" onPress={() => router.push("/vendor/settings" as never)} />}
    >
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
            <View style={[styles.tools, { paddingHorizontal: horizontalPadding }]}>
              <Chip label="All" selected={show === "all"} onPress={() => setShow("all")} />
              <Chip label="Unread" selected={show === "unread"} onPress={() => setShow("unread")} />
              <View style={styles.grow} />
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
          ) : feed.failed && !mine.length ? (
            <ErrorState error="We couldn’t load your notifications." onRetry={() => void refreshActivity({ silent: false })} />
          ) : (
            <EmptyState
              icon="bell"
              title={show === "unread" ? "Nothing unread" : "No seller notifications yet"}
              message={show === "unread" ? "You’re all caught up." : "Order, payout and stock alerts for your shop will appear here."}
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
            <>
              {first ? (
                <Txt variant="subheading" accessibilityRole="header" style={[styles.day, { paddingHorizontal: horizontalPadding }]}>
                  {day}
                </Txt>
              ) : null}
              <NoticeRow item={item} inset={horizontalPadding} onOpen={open} />
            </>
          );
        }}
      />
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  tools: { paddingTop: 4, flexDirection: "row", alignItems: "center", gap: 8 },
  mark: { paddingHorizontal: 0 },
  grow: { flex: 1 },
  day: { paddingTop: 20, paddingBottom: 4 },
});
