import { NoticeRow } from "@/components/activity/NoticeRow";
import { SignInState } from "@/components/orders/SignInState";
import { Button, EmptyState, ErrorState, IconButton, RowSkeleton, ScreenHeader, Segmented, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useActivityFeed, type ActivityItem } from "@/hooks/useActivityFeed";
import { useResponsive } from "@/styles/responsive";
import { router, useFocusEffect, type Href } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshControl, SectionList, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SETTINGS = "/(root)/screens/profileScreens/personalization/Notification" as Href;

export default function NotificationScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const { user, isHydrating } = useAuth();
  const feed = useActivityFeed();
  const { hasMoreActivity, isLoadingMore, loadMoreActivity, markAsRead, markAllAsRead, refreshActivity } = feed;
  const [show, setShow] = useState<"all" | "unread">("all");
  const [marking, setMarking] = useState(false);

  useFocusEffect(
    useCallback(() => {
      void refreshActivity({ silent: true });
    }, [refreshActivity]),
  );

  const sections = useMemo(
    () =>
      show === "all"
        ? feed.sections
        : feed.sections
            .map((section) => ({ ...section, data: section.data.filter((item) => !item.isRead) }))
            .filter((section) => section.data.length),
    [feed.sections, show],
  );

  // An unread one can be further down than what has been loaded so far.
  const looking = show === "unread" && feed.unreadCount > 0 && !sections.length && hasMoreActivity && !feed.failed;
  useEffect(() => {
    if (looking && !isLoadingMore) void loadMoreActivity();
  }, [isLoadingMore, loadMoreActivity, looking]);

  const open = useCallback(
    (item: ActivityItem) => {
      if (!item.isRead) void markAsRead([item.id]);
      if (item.href) router.push(item.href as Href);
    },
    [markAsRead],
  );

  const markAll = async () => {
    setMarking(true);
    await markAllAsRead();
    setMarking(false);
  };

  const page = [styles.page, { backgroundColor: colors.background }];
  if (!user && !isHydrating) {
    return (
      <View style={page}>
        <ScreenHeader title="Notifications" />
        <SignInState icon="bell" title="Log in to see your notifications" message="Updates about your orders and account show up here." />
      </View>
    );
  }

  const waiting = !feed.hasLoadedOnce || feed.isInitialLoading || looking;
  const unread = feed.unreadCount;

  return (
    <View style={page}>
      <ScreenHeader
        title="Notifications"
        actions={<IconButton icon="settings" label="Notification settings" onPress={() => router.push(SETTINGS)} />}
      />
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        refreshControl={
          <RefreshControl refreshing={feed.isPullRefreshing} onRefresh={feed.pullToRefresh} tintColor={colors.muted} colors={[colors.accent]} />
        }
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (hasMoreActivity && !isLoadingMore) void loadMoreActivity();
        }}
        ListHeaderComponent={
          feed.items.length ? (
            <View style={[styles.head, { paddingHorizontal: horizontalPadding }]}>
              <Segmented
                options={[
                  { value: "all", label: "All" },
                  { value: "unread", label: "Unread" },
                ]}
                value={show}
                onChange={setShow}
              />
              <View style={styles.count}>
                <Txt variant="label" color="muted" style={styles.grow} accessibilityLiveRegion="polite">
                  {unread ? `${unread} unread` : "You’re all caught up"}
                </Txt>
                {unread ? <Button label="Mark all read" size="sm" variant="ghost" loading={marking} onPress={() => void markAll()} /> : null}
              </View>
            </View>
          ) : undefined
        }
        renderSectionHeader={({ section }) => (
          <Txt variant="subheading" accessibilityRole="header" style={[styles.day, { paddingHorizontal: horizontalPadding }]}>
            {section.title}
          </Txt>
        )}
        renderItem={({ item }) => <NoticeRow item={item} inset={horizontalPadding} onOpen={open} />}
        ListEmptyComponent={
          waiting ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : feed.failed && !feed.items.length ? (
            <ErrorState error="We couldn’t load your notifications." onRetry={() => void refreshActivity({ silent: false })} />
          ) : show === "unread" ? (
            <EmptyState icon="bell" title="Nothing unread" message="You’re all caught up." action={{ label: "Show all", onPress: () => setShow("all") }} />
          ) : (
            <EmptyState icon="bell" title="No notifications yet" message="Updates about your orders and account will show up here." />
          )
        }
        ListFooterComponent={
          isLoadingMore && sections.length ? (
            <View style={{ paddingHorizontal: horizontalPadding }}>
              <RowSkeleton />
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  head: { paddingTop: 8, gap: 4 },
  count: { flexDirection: "row", alignItems: "center", minHeight: 48 },
  grow: { flex: 1 },
  day: { paddingTop: 16, paddingBottom: 4 },
});
