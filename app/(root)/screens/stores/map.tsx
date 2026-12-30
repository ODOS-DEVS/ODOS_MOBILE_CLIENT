import StoreLocationExperience from "@/components/store/StoreLocationExperience";
import { EmptyState, ErrorState, ScreenHeader, Skeleton } from "@/components/ui";
import { radius } from "@/constants/theme";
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
      <ScreenHeader onBack={() => goBackOr(router, { fallback: "/(root)/screens/stores/stores" })} />
      {store ? (
        <StoreLocationExperience store={store} />
      ) : isLoading ? (
        <Skeleton height="96%" round={radius.sheet} style={{ width: "auto", margin: 12 }} />
      ) : problem ? (
        <ErrorState error={problem} onRetry={() => void refresh()} />
      ) : (
        <EmptyState icon="store" title="We couldn’t find that store" message="It may have closed." />
      )}
    </View>
  );
}
