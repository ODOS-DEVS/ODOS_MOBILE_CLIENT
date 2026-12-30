import { Wordmark } from "@/components/brand/Wordmark";
import { IconButton } from "@/components/ui/IconButton";
import { Txt } from "@/components/ui/Txt";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
import { useChatInbox } from "@/hooks/useChatInbox";
import { useActivityFeed } from "@/hooks/useActivityFeed";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useResponsive } from "@/styles/responsive";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

export const HomeHeader = () => {
  const { horizontalPadding } = useResponsive();
  const { user } = useAuth();
  const { wishlist } = useWishlist();
  const { unreadCount } = useActivityFeed();
  const { unreadCount: unreadMessages } = useChatInbox();
  const { requireAuth } = useRequireAuth();

  const firstName = user?.full_name?.trim().split(/\s+/)[0];

  return (
    <View style={{ paddingHorizontal: horizontalPadding }}>
    <View style={styles.row}>
      <Wordmark size={31} style={styles.logo} />
      <IconButton
        icon="heart-outline"
        variant="soft"
        label="Saved items"
        count={wishlist.length}
        onPress={() => router.push("/(root)/(tabs)/wishlist")}
      />
      <IconButton
        icon="message-circle"
        variant="soft"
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
        variant="soft"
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
      <Txt variant="title" numberOfLines={2} style={styles.hello}>
        {greeting()}
        {firstName ? `, ${firstName}` : ""}
      </Txt>
    </View>
  );
};

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 56 },
  logo: { flex: 1 },
  hello: { marginTop: 10, marginBottom: 8 },
});
