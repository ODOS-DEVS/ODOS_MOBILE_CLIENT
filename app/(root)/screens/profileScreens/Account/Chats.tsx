import { ThreadList } from "@/components/chat/ThreadList";
import { SignInState } from "@/components/orders/SignInState";
import { Icon, ListRow, ScreenHeader } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/styles/responsive";
import { goBackOr } from "@/utils/navigation";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback } from "react";
import { StyleSheet, View } from "react-native";

/** A shopper's conversations with stores, and the way to ODOS itself. */
export default function ChatsScreen() {
  const { colors } = useTheme();
  const { user, isHydrating } = useAuth();
  const { customerThreads, isLoadingCustomerThreads, threadsLoadError, loadCustomerThreads } = useChat();
  const { horizontalPadding } = useResponsive();
  const some = customerThreads.length > 0;

  useFocusEffect(
    useCallback(() => {
      if (user) void loadCustomerThreads({ silent: some });
    }, [loadCustomerThreads, some, user]),
  );

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Messages" onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" })} />
      {!user && !isHydrating ? (
        <SignInState icon="message-circle" title="Log in to see your messages" message="Your conversations with shops stay in your account." />
      ) : (
        <ThreadList
          threads={customerThreads}
          loading={isLoadingCustomerThreads || isHydrating}
          failed={Boolean(threadsLoadError)}
          onReload={() => loadCustomerThreads()}
          header={
            <ListRow
              leading={
                <View style={[styles.face, { backgroundColor: colors.accentSoft }]}>
                  <Icon name="headset" size={20} color={colors.accentInk} />
                </View>
              }
              title="ODOS Support"
              description="Help with orders and payments"
              onPress={() => router.push("/(root)/screens/support/chat")}
              style={{ gap: 12, paddingHorizontal: some ? 0 : horizontalPadding }}
            />
          }
          empty={{
            icon: "message-circle",
            title: "No messages yet",
            message: "Ask a shop about a product and the conversation stays here.",
            action: { label: "Browse shops", onPress: () => router.push("/(root)/screens/stores/stores") },
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  face: { width: 48, height: 48, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
});
