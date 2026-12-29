import { ThreadRow, threadFace } from "@/components/chat/ThreadRow";
import SearchField from "@/components/search/SearchField";
import { EmptyState, ErrorState, RowSkeleton, type EmptyStateProps } from "@/components/ui";
import type { ChatThread } from "@/types/chat";
import { useResponsive } from "@/styles/responsive";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Fewer than this and looking is quicker than typing. */
const SEARCH_FROM = 6;

export function openThread(thread: ChatThread, selling: boolean) {
  router.push({
    pathname: "/(root)/screens/productDetails/chat/[vendorId]",
    params: {
      vendorId: thread.store.id,
      vendorName: threadFace(thread, selling).name,
      threadId: thread.id,
      ...(selling ? { viewer: "vendor" } : {}),
    },
  });
}

/** Every conversation on one side of the app, newest first, with a search once there are many. */
export function ThreadList({
  threads,
  selling = false,
  loading,
  failed,
  onReload,
  empty,
  header,
}: {
  threads: ChatThread[];
  selling?: boolean;
  loading: boolean;
  failed: boolean;
  onReload: () => Promise<void>;
  empty: EmptyStateProps;
  header?: React.ReactNode;
}) {
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [pulling, setPulling] = useState(false);
  const found = useMemo(() => {
    const words = query.trim().toLowerCase();
    if (!words) return threads;
    return threads.filter((thread) =>
      [threadFace(thread, selling).name, thread.product?.title, thread.service?.title, thread.lastMessageText].some((text) =>
        text?.toLowerCase().includes(words),
      ),
    );
  }, [query, selling, threads]);

  if (!threads.length) {
    if (failed) return <ErrorState title="Your messages didn’t load" onRetry={() => void onReload()} retrying={loading} />;
    if (loading) {
      return (
        <View style={{ paddingHorizontal: horizontalPadding }}>
          {[0, 1, 2, 3, 4].map((row) => (
            <RowSkeleton key={row} />
          ))}
        </View>
      );
    }
    return (
      <>
        {header}
        <EmptyState {...empty} />
      </>
    );
  }

  return (
    <FlatList
      data={found}
      keyExtractor={(thread) => thread.id}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 96 }]}
      refreshControl={
        <RefreshControl
          refreshing={pulling}
          onRefresh={() => {
            setPulling(true);
            void onReload().finally(() => setPulling(false));
          }}
        />
      }
      ListHeaderComponent={
        <>
          {header}
          {threads.length >= SEARCH_FROM ? (
            <SearchField embedded placeholder="Search your messages" value={query} onChangeText={setQuery} containerStyle={styles.search} />
          ) : null}
        </>
      }
      ListEmptyComponent={<EmptyState compact icon="search" title="No conversation matches" message="Try a store’s name, or a word from the message." />}
      renderItem={({ item, index }) => (
        <ThreadRow thread={item} selling={selling} divider={index < found.length - 1} onPress={() => openThread(item, selling)} />
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { width: "100%", maxWidth: 720, alignSelf: "center" },
  search: { marginTop: 4, marginBottom: 8 },
});
