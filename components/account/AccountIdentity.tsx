import { Button, Icon, IconButton, Press, Segmented, Txt } from "@/components/ui";
import UserAvatar from "@/components/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useTheme } from "@/context/ThemeContext";
import { useActivityFeed } from "@/hooks/useActivityFeed";
import { useVendorQuickAccess } from "@/hooks/useVendorQuickAccess";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import { openSignInFromApp, openSignUpFromApp } from "@/utils/authNavigation";
import { switchWorkspaceMode } from "@/utils/workspaceNavigation";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const PROFILE = "/(root)/screens/profileScreens/CustomerProfile" as Href;

function memberSince(iso?: string) {
  const date = new Date(iso ?? "");
  if (Number.isNaN(date.getTime())) return null;
  return `Member since ${date.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`;
}

function Bell() {
  const { unreadCount } = useActivityFeed();
  return (
    <IconButton
      icon="bell"
      label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
      count={unreadCount}
      onPress={() => router.push("/(root)/screens/Notification" as Href)}
    />
  );
}

/** Who is using the app, and for sellers which side of it they are on. */
export function AccountIdentity() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { showToast } = useToast();
  const { isApprovedVendor, storeLabel } = useVendorQuickAccess();
  const mode = useWorkspaceModeStore((state) => state.mode);
  if (!user) return null;
  const since = memberSince(user.created_at);

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Press
          onPress={() => router.push(PROFILE)}
          sink={0.99}
          accessibilityLabel={`${user.full_name}, ${user.email}`}
          accessibilityHint="Opens your profile"
          style={styles.person}
        >
          <UserAvatar avatarUrl={user.avatar_url} size={64} />
          <View style={styles.words}>
            <Txt variant="heading" numberOfLines={2}>
              {user.full_name}
            </Txt>
            <Txt variant="small" color="muted" numberOfLines={1}>
              {user.email}
            </Txt>
            {since ? (
              <Txt variant="small" color="muted">
                {since}
              </Txt>
            ) : null}
          </View>
        </Press>
        <Bell />
      </View>
      {isApprovedVendor ? (
        <Segmented
          options={[
            { value: "shop_and_sell", label: "Shopping" },
            { value: "sell_only", label: storeLabel },
          ]}
          value={mode}
          onChange={(next) => {
            void switchWorkspaceMode(next);
            showToast(next === "sell_only" ? `Switched to ${storeLabel}` : "Switched to shopping", "success");
          }}
          style={styles.sides}
        />
      ) : null}
      {user.is_verified ? null : (
        <View style={[styles.unverified, { backgroundColor: colors.warningSoft }]}>
          <Icon name="mail" size={18} color={colors.warning} />
          <Txt variant="small" color="warning" style={styles.words}>
            Your email isn’t confirmed yet.
          </Txt>
        </View>
      )}
    </View>
  );
}

/** The top of the page for someone who isn't logged in. */
export function GuestIdentity() {
  return (
    <View style={styles.guest}>
      <Txt variant="title" accessibilityRole="header">
        Your ODOS account
      </Txt>
      <Txt color="muted">Log in to follow your orders, keep your addresses and pay from your wallet.</Txt>
      <View style={styles.actions}>
        <Button size="lg" label="Log in" onPress={() => openSignInFromApp(router)} style={styles.action} />
        <Button size="lg" variant="outline" label="Create account" onPress={() => openSignUpFromApp(router)} style={styles.action} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 16 },
  row: { flexDirection: "row", alignItems: "flex-start", gap: 4 },
  person: { flex: 1, minWidth: 0, flexDirection: "row", alignItems: "center", gap: 14 },
  words: { flex: 1, minWidth: 0, gap: 1 },
  sides: { marginTop: 2 },
  unverified: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 12 },
  guest: { gap: 10, paddingTop: 12 },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8 },
  action: { flexGrow: 1, flexBasis: 140 },
});
