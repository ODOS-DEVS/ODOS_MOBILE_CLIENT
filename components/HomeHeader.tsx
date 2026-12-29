import { IconButton } from "@/components/ui/IconButton";
import { Press } from "@/components/ui/Press";
import { Txt } from "@/components/ui/Txt";
import UserAvatar from "@/components/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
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
  const { requireAuth } = useRequireAuth();

  const firstName = user?.full_name?.trim().split(/\s+/)[0];

  return (
    <View style={[styles.row, { paddingLeft: horizontalPadding, paddingRight: horizontalPadding - 12 }]}>
      <Press
        onPress={() => router.push("/(root)/(tabs)/profile")}
        accessibilityLabel={firstName ? `${firstName}, your account` : "Log in or see your account"}
        style={styles.person}
      >
        <UserAvatar avatarUrl={user?.avatar_url} gender={user?.gender} size={40} />
        <View style={styles.words}>
          <Txt variant="small" color="muted" numberOfLines={1}>
            {greeting()}
          </Txt>
          <Txt variant="subheading" numberOfLines={1}>
            {firstName ?? "Welcome to ODOS"}
          </Txt>
        </View>
      </Press>
      <IconButton
        icon="heart-outline"
        label="Saved items"
        count={wishlist.length}
        onPress={() => router.push("/(root)/(tabs)/wishlist")}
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
  row: { flexDirection: "row", alignItems: "center", paddingVertical: 8 },
  person: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48, minWidth: 0 },
  words: { flex: 1, minWidth: 0 },
});
