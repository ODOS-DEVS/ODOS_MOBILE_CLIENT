import { SignInState } from "@/components/orders/SignInState";
import { QuoteScreen } from "@/components/services/QuoteScreen";
import { ScreenHeader } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useLocalSearchParams } from "expo-router";
import React from "react";
import { View } from "react-native";

export default function QuoteRoute() {
  const { quotationId = "" } = useLocalSearchParams<{ quotationId: string }>();
  const { colors } = useTheme();
  const { user, isHydrating } = useAuth();
  if (!user && !isHydrating) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <ScreenHeader title="Your quote" />
        <SignInState icon="file-text" title="Log in to see this quote" message="Quotes belong to the ODOS account that asked for them." />
      </View>
    );
  }
  return <QuoteScreen quotationId={quotationId} viewer="customer" />;
}
