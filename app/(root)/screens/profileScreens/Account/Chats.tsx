import { ThreadList } from "@/components/chat/ThreadList";
import { SignInState } from "@/components/orders/SignInState";
import { ListRow, RowGroup, ScreenHeader } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useChat } from "@/context/ChatContext";
import { useTheme } from "@/context/ThemeContext";
import { goBackOr } from "@/utils/navigation";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback } from "react";
import { StyleSheet, View } from "react-native";

/** A shopper's conversations with stores, and the way to ODOS itself. */
export default function ChatsScreen() {
  const { colors } = useTheme();
  const { user, isHydrating } = useAuth();
  const { customerThreads, isLoadingCustomerThreads, threadsLoadError, loadCustomerThreads } = useChat();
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
        <SignInState icon="message-circle" title="Log in to see your messages" message="Your conversations with stores stay in your account." />
      ) : (
        <ThreadList
          threads={customerThreads}
          loading={isLoadingCustomerThreads || isHydrating}
          failed={Boolean(threadsLoadError)}
          onReload={() => loadCustomerThreads()}
          header={
            <RowGroup style={styles.odos}>
              <ListRow
                icon="headset"
                title="ODOS Support"
                description="Help with an order, a payment or your account"
                onPress={() => router.push("/(root)/screens/support/chat")}
              />
            </RowGroup>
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

const styles = StyleSheet.create({ fill: { flex: 1 }, odos: { marginTop: 4, marginBottom: 8 } });
