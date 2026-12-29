import StoreCard from "@/components/cards/StoreCard";
import { PageIntro } from "@/components/catalog/PageIntro";
import { CardSkeleton, EmptyState, ErrorState, ScreenHeader } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useSavedStores } from "@/hooks/useSavedStores";
import { PRODUCT_CARD_GAP_X, useResponsive } from "@/styles/responsive";
import { openSignInFromApp } from "@/utils/authNavigation";
import { router } from "expo-router";
import React, { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";

export default function SavedStoresScreen() {
  const { colors } = useTheme();
  const { user } = useAuth();
  const { width, horizontalPadding: pad, responsiveColumns: columns } = useResponsive();
  const { stores, isLoading, problem, refresh } = useSavedStores();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const card = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);
  const count = stores.length;

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader />
      <FlatList
        key={columns}
        data={user ? stores : []}
        keyExtractor={(store) => store.id}
        numColumns={columns}
        columnWrapperStyle={[styles.row, { paddingHorizontal: pad }]}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <StoreCard store={item} width={card} />}
        refreshControl={user ? <RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} /> : undefined}
        ListHeaderComponent={
          <PageIntro
            title="Saved stores"
            message={user && count ? `${count} ${count === 1 ? "store" : "stores"} saved to your account.` : undefined}
            inset={pad}
          />
        }
        ListEmptyComponent={
          !user ? (
            <EmptyState
              icon="bookmark-outline"
              title="Log in to see your saved stores"
              message="They follow your account, so they are there on any phone or computer you log in from."
              action={{ label: "Log in", onPress: () => openSignInFromApp(router) }}
              secondary={{ label: "Browse stores", onPress: () => router.push("/(root)/screens/stores/stores") }}
            />
          ) : isLoading ? (
            <View accessibilityLabel="Loading saved stores" style={[styles.waiting, { paddingHorizontal: pad }]}>
              {Array.from({ length: columns * 2 }, (_, index) => (
                <CardSkeleton key={index} width={card} ratio={16 / 11} />
              ))}
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : (
            <EmptyState
              icon="bookmark-outline"
              title="No saved stores yet"
              message="Find a store you like and press Save store. It will be here next time."
              action={{ label: "Browse stores", onPress: () => router.push("/(root)/screens/stores/stores") }}
            />
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingBottom: 96 },
  row: { gap: PRODUCT_CARD_GAP_X, marginBottom: 26 },
  waiting: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: 26 },
});
