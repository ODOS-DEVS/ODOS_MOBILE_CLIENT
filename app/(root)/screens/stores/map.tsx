import { StoreMapSkeleton } from "@/components/loaders/CommerceSkeletons";
import StoreLocationExperience from "@/components/store/StoreLocationExperience";
import { EmptyState, ErrorState, ScreenHeader } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useStore } from "@/hooks/useCommerce";
import { goBackOr } from "@/utils/navigation";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { View } from "react-native";

export default function StoreMapScreen() {
  const { storeId } = useLocalSearchParams<{ storeId: string }>();
  const { colors } = useTheme();
  const { store, isLoading, problem, refresh } = useStore({ storeId });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title="Store location" onBack={() => goBackOr(router, { fallback: "/(root)/screens/stores/stores" })} />
      {store ? (
        <StoreLocationExperience store={store} />
      ) : isLoading ? (
        <StoreMapSkeleton />
      ) : problem ? (
        <ErrorState error={problem} onRetry={() => void refresh()} />
      ) : (
        <EmptyState icon="store" title="We couldn’t find that store" message="It may have closed." />
      )}
    </View>
  );
}
