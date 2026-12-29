import { ResourceRow, ResourceRowsLoading } from "@/components/help/resources/ResourceRow";
import { SignInState } from "@/components/orders/SignInState";
import { EmptyState, ErrorState, ScreenHeader, Segmented } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useMyResources } from "@/hooks/useResources";
import { useResponsive } from "@/styles/responsive";
import { goBackOr } from "@/utils/navigation";
import { router, type Href } from "expo-router";
import React, { useState } from "react";
import { FlatList, RefreshControl, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const HUB = "/(root)/screens/profileScreens/helpAndSupport/Resources" as Href;

const EMPTY = {
  saved: { title: "Nothing saved yet", message: "Save a guide or video and it waits for you here, on any device." },
  history: { title: "Nothing opened yet", message: "Guides and videos you open are listed here." },
} as const;

export default function SavedResourcesScreen() {
  const { colors } = useTheme();
  const { user, isHydrating } = useAuth();
  const { horizontalPadding } = useResponsive();
  const insets = useSafeAreaInsets();
  const [list, setList] = useState<"saved" | "history">("saved");
  const { data, error, isLoading, reload } = useMyResources(list);

  let empty: React.ReactElement;
  if (data) {
    empty = <EmptyState icon={list === "saved" ? "bookmark" : "history"} {...EMPTY[list]} action={{ label: "Browse resources", variant: "outline", onPress: () => router.navigate(HUB) }} />;
  } else if (error && !isLoading) {
    empty = <ErrorState error={error} onRetry={() => void reload()} />;
  } else {
    empty = <ResourceRowsLoading />;
  }

  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Saved and history" onBack={() => goBackOr(router, { fallback: HUB })} />
      {!user && !isHydrating ? (
        <SignInState icon="bookmark" title="Sign in to save resources" message="Saved videos and guides follow you to any device." />
      ) : (
        <>
          <Segmented
            value={list}
            onChange={setList}
            options={[
              { value: "saved", label: "Saved" },
              { value: "history", label: "History" },
            ]}
            style={{ marginHorizontal: horizontalPadding }}
          />
          <FlatList
            data={data ?? []}
            keyExtractor={(resource) => resource.id}
            renderItem={({ item, index }) => <ResourceRow resource={item} divider={index < (data?.length ?? 0) - 1} />}
            contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingTop: 8, paddingBottom: insets.bottom + 24 }}
            refreshControl={<RefreshControl refreshing={Boolean(data) && isLoading} onRefresh={() => void reload()} tintColor={colors.muted} />}
            ListEmptyComponent={empty}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({ page: { flex: 1 } });
