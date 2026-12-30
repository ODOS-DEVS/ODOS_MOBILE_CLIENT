import StoreCard from "@/components/cards/StoreCard";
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
  const { width, horizontalPadding: pad, isTablet } = useResponsive();
  const { stores, isLoading, problem, refresh } = useSavedStores();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const columns = isTablet ? 2 : 1;
  const card = Math.floor((width - pad * 2 - PRODUCT_CARD_GAP_X * (columns - 1)) / columns);
  const count = stores.length;

  const pull = async () => {
    setIsRefreshing(true);
    await refresh();
    setIsRefreshing(false);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Saved shops" subtitle={user && count ? `${count} ${count === 1 ? "shop" : "shops"}` : undefined} />
      <FlatList
        key={columns}
        data={user ? stores : []}
        keyExtractor={(store) => store.id}
        numColumns={columns}
        columnWrapperStyle={columns > 1 ? styles.row : undefined}
        contentContainerStyle={[styles.list, { paddingHorizontal: pad }]}
        ItemSeparatorComponent={Space}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => <StoreCard store={item} width={card} ratio={WIDE} />}
        refreshControl={user ? <RefreshControl refreshing={isRefreshing} onRefresh={() => void pull()} tintColor={colors.muted} /> : undefined}
        ListEmptyComponent={
          !user ? (
            <EmptyState
              icon="bookmark-outline"
              title="Log in to see your saved shops"
              message="They follow your account, so they are there on any phone or computer you log in from."
              action={{ label: "Log in", onPress: () => openSignInFromApp(router) }}
              secondary={{ label: "Browse shops", onPress: () => router.push("/(root)/screens/stores/stores") }}
            />
          ) : isLoading ? (
            <View accessibilityLabel="Loading saved shops" style={styles.waiting}>
              {Array.from({ length: columns * 2 }, (_, index) => (
                <CardSkeleton key={index} width={card} ratio={WIDE} />
              ))}
            </View>
          ) : problem ? (
            <ErrorState error={problem} onRetry={() => void refresh()} />
          ) : (
            <EmptyState
              icon="bookmark-outline"
              title="No saved shops yet"
              message="Save a shop you like and it will be one tap away."
              action={{ label: "Browse shops", onPress: () => router.push("/(root)/screens/stores/stores") }}
            />
          )
        }
      />
    </View>
  );
}

/** The same low covers as the list of all shops. */
const WIDE = 2.6;
const Space = () => <View style={styles.space} />;

const styles = StyleSheet.create({
  screen: { flex: 1 },
  list: { paddingTop: 4, paddingBottom: 96 },
  row: { gap: PRODUCT_CARD_GAP_X },
  space: { height: 14 },
  waiting: { flexDirection: "row", flexWrap: "wrap", columnGap: PRODUCT_CARD_GAP_X, rowGap: 14 },
});
