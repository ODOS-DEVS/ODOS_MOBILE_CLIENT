import { ThreadList } from "@/components/chat/ThreadList";
import { SignInState } from "@/components/orders/SignInState";
import { Icon, Press, ScreenHeader, Txt } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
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
      <ScreenHeader title={user ? undefined : "Messages"} onBack={() => goBackOr(router, { fallback: "/(root)/(tabs)/profile" })} />
      {!user && !isHydrating ? (
        <SignInState icon="message-circle" title="Log in to see your messages" message="Your conversations with stores stay in your account." />
      ) : (
        <ThreadList
          threads={customerThreads}
          loading={isLoadingCustomerThreads || isHydrating}
          failed={Boolean(threadsLoadError)}
          onReload={() => loadCustomerThreads()}
          header={
            <View style={some ? null : { paddingHorizontal: horizontalPadding }}>
              <Txt variant="title">Messages</Txt>
              <Press sink={0.99} onPress={() => router.push("/(root)/screens/support/chat")} style={styles.odos}>
                <View style={[styles.face, { backgroundColor: cloth.dot.fill }]}>
                  <Icon name="headset" size={26} strokeWidth={2.2} color={cloth.dot.ink} />
                </View>
                <View style={styles.fill}>
                  <Txt weight="semibold">ODOS Support</Txt>
                  <Txt variant="label" weight="regular" color="muted">
                    Real people, for orders and payments
                  </Txt>
                </View>
              </Press>
            </View>
          }
          empty={{
            icon: "message-circle",
            title: "No messages yet",
            message: "Ask a store about a product and the conversation stays here.",
            action: { label: "Browse stores", onPress: () => router.push("/(root)/screens/stores/stores") },
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  odos: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 84, marginTop: 8, paddingVertical: 10 },
  face: { width: 58, height: 58, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
});
