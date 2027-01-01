import StoreLocationExperience from "@/components/store/StoreLocationExperience";
import { EmptyState, ErrorState, ScreenHeader, Skeleton } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useStore } from "@/hooks/useCommerce";
import { useResponsive } from "@/styles/responsive";
import { goBackOr } from "@/utils/navigation";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import { View } from "react-native";

export default function StoreMapScreen() {
  const { storeId, title } = useLocalSearchParams<{ storeId: string; title?: string }>();
  const { colors } = useTheme();
  const { horizontalPadding: pad } = useResponsive();
  const { store, isLoading, problem, refresh } = useStore({ storeId });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScreenHeader title={store?.title ?? title} subtitle="Where to find them" onBack={() => goBackOr(router, { fallback: "/(root)/screens/stores/stores" })} />
      {store ? (
        <StoreLocationExperience store={store} />
      ) : isLoading ? (
        <Skeleton round={radius.lg} style={{ width: "auto", aspectRatio: 2.4, marginHorizontal: pad }} />
      ) : problem ? (
        <ErrorState error={problem} onRetry={() => void refresh()} />
      ) : (
        <EmptyState icon="store" title="We couldn’t find that shop" message="It may have closed." />
      )}
    </View>
  );
}
