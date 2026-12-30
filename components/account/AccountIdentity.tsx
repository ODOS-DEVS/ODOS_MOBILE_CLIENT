import { Button, haptic, Icon, IconButton, Press, Txt } from "@/components/ui";
import UserAvatar from "@/components/UserAvatar";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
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
  return `On ODOS since ${date.toLocaleDateString("en-GB", { month: "long", year: "numeric" })}`;
}

/** Who is using the app, on one line. */
export function AccountIdentity({ onSettings }: { onSettings: () => void }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { unreadCount } = useActivityFeed();
  if (!user) return null;
  const since = memberSince(user.created_at);

  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        <Press onPress={() => router.push(PROFILE)} sink={0.98} accessibilityLabel={`${user.full_name}. Your photo and details`} style={styles.who}>
          <UserAvatar avatarUrl={user.avatar_url} name={user.full_name} size={48} />
          <View style={styles.grow}>
            <Txt variant="heading" numberOfLines={1}>
              {user.full_name}
            </Txt>
            {since ? (
              <Txt variant="small" color="muted" numberOfLines={1}>
                {since}
              </Txt>
            ) : null}
          </View>
        </Press>
        <IconButton
          icon="bell"
          label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
          count={unreadCount}
          onPress={() => router.push("/(root)/screens/Notification" as Href)}
        />
        <IconButton icon="settings" label="Settings" onPress={onSettings} />
      </View>
      {user.is_verified ? null : (
        <View style={[styles.unverified, { backgroundColor: colors.warningSoft }]}>
          <Icon name="mail" size={18} color={colors.warning} />
          <Txt variant="label" color="warning" style={styles.grow}>
            Your email isn’t confirmed yet.
          </Txt>
        </View>
      )}
    </View>
  );
}

/** A line that leads to the other side of the app. */
function Strip({ title, line, onPress }: { title: string; line: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Press
      onPress={() => {
        haptic.press();
        onPress();
      }}
      sink={0.985}
      accessibilityLabel={`${title}. ${line}`}
      style={[styles.strip, { backgroundColor: colors.accentSoft }]}
    >
      <Icon name="store" size={22} color={colors.accentInk} />
      <View style={styles.grow}>
        <Txt variant="label" weight="bold" numberOfLines={1}>
          {title}
        </Txt>
        <Txt variant="small" numberOfLines={2}>
          {line}
        </Txt>
      </View>
      <Icon name="chevron-right" size={18} color={colors.foreground} />
    </Press>
  );
}

/** Over to the shop, or back from it. Only for people who have one. */
export function SideSwitch() {
  const { showToast } = useToast();
  const { isApprovedVendor, storeLabel, pendingOrders } = useVendorQuickAccess();
  const selling = useWorkspaceModeStore((state) => state.mode) === "sell_only";
  if (!isApprovedVendor) return null;
  const go = (next: "sell_only" | "shop_and_sell") => {
    void switchWorkspaceMode(next);
    showToast(next === "sell_only" ? `Switched to ${storeLabel}` : "Switched to shopping", "success");
  };
  if (selling) return <Strip title="Go shopping" line={`Leave ${storeLabel} for now`} onPress={() => go("shop_and_sell")} />;
  const waiting = pendingOrders === 1 ? "1 order is waiting" : pendingOrders ? `${pendingOrders} orders are waiting` : "Go to your shop";
  return <Strip title={storeLabel} line={waiting} onPress={() => go("sell_only")} />;
}

const APPLIED: Record<string, string> = {
  pending: "We’re checking your application",
  under_review: "We’re checking your application",
  rejected: "Your application needs changes",
  suspended: "Your shop is suspended. See why",
};

/** For everyone else: an invitation, or how their application is doing. */
export function SellOnOdos() {
  const { vendorStatus, isApprovedVendor } = useVendorQuickAccess();
  if (isApprovedVendor) return null;
  const applied = APPLIED[vendorStatus];
  return (
    <Strip
      title="Sell on ODOS"
      line={applied ?? "Open a shop from this phone"}
      onPress={() => router.push((applied ? "/vendor/application-status" : "/vendor/apply") as Href)}
    />
  );
}

/** The top of the page for someone who isn't logged in. */
export function GuestIdentity() {
  return (
    <View style={styles.guest}>
      <Txt variant="title">Your account</Txt>
      <Txt color="muted">Log in to follow your orders, keep your addresses and pay from your wallet.</Txt>
      <View style={styles.actions}>
        <Button variant="accent" label="Log in" onPress={() => openSignInFromApp(router)} style={styles.action} />
        <Button variant="outline" label="Create account" onPress={() => openSignUpFromApp(router)} style={styles.action} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  bar: { flexDirection: "row", alignItems: "center", marginRight: -10 },
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1, minWidth: 0 },
  unverified: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 10 },
  strip: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingHorizontal: 14, paddingVertical: 10, borderRadius: radius.lg, borderCurve: "continuous" },
  guest: { gap: 6 },
  actions: { flexDirection: "row", gap: 10, marginTop: 12 },
  action: { flex: 1, paddingHorizontal: 8 },
});
