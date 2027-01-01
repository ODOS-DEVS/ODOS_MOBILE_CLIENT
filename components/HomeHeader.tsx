import { Wordmark } from "@/components/brand/Wordmark";
import { IconButton } from "@/components/ui/IconButton";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
import { useChatInbox } from "@/hooks/useChatInbox";
import { useActivityFeed } from "@/hooks/useActivityFeed";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useResponsive } from "@/styles/responsive";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export const HomeHeader = () => {
  const { horizontalPadding } = useResponsive();
  const { user } = useAuth();
  const { wishlist } = useWishlist();
  const { unreadCount } = useActivityFeed();
  const { unreadCount: unreadMessages } = useChatInbox();
  const { requireAuth } = useRequireAuth();

  return (
    <View style={[styles.row, { marginLeft: horizontalPadding, marginRight: horizontalPadding - 12 }]}>
      <Wordmark size={27} style={styles.logo} />
      <IconButton
        icon="heart-outline"
        label="Saved items"
        count={wishlist.length}
        onPress={() => router.push("/(root)/(tabs)/wishlist")}
      />
      <IconButton
        icon="message-circle"
        label="Messages"
        count={user ? unreadMessages : 0}
        onPress={() => {
          if (requireAuth({ title: "Log in to see messages", message: "Your chats with shops are kept in your account." })) {
            router.push("/(root)/screens/profileScreens/Account/Chats");
          }
        }}
      />
      <IconButton
        icon="bell"
        label="Notifications"
        count={user ? unreadCount : 0}
        onPress={() => {
          if (
            requireAuth({
              title: "Log in to see notifications",
              message: "Your order updates and messages from ODOS are kept in your account.",
            })
          ) {
            router.push("/(root)/screens/Notification");
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", minHeight: 48 },
  logo: { flex: 1 },
});
