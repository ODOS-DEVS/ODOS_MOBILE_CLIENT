import { Button, haptic, Icon, IconButton, Press, Txt } from "@/components/ui";
import UserAvatar from "@/components/UserAvatar";
import { cloth, radius } from "@/constants/theme";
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

/** Who is using the app, in the largest words on the page. */
export function AccountIdentity({ onSettings }: { onSettings: () => void }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { unreadCount } = useActivityFeed();
  if (!user) return null;
  const since = memberSince(user.created_at);

  return (
    <View style={styles.wrap}>
      <View style={styles.bar}>
        <Press onPress={() => router.push(PROFILE)} sink={0.92} accessibilityLabel="Your photo and details" style={styles.face}>
          <UserAvatar avatarUrl={user.avatar_url} name={user.full_name} size={64} />
        </Press>
        <IconButton
          icon="bell"
          variant="soft"
          size={48}
          label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
          count={unreadCount}
          onPress={() => router.push("/(root)/screens/Notification" as Href)}
        />
        <IconButton icon="settings" variant="soft" size={48} label="Settings" onPress={onSettings} />
      </View>
      <View>
        <Txt variant="hero" numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.6} maxFontSizeMultiplier={1.2}>
          {user.full_name}
        </Txt>
        {since ? <Txt color="muted">{since}</Txt> : null}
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

/** One wide strip of cloth that leads somewhere big, such as the other side of the app. */
function Strip({ title, line, onPress }: { title: string; line: string; onPress: () => void }) {
  const { fill, ink } = cloth.maize;
  return (
    <Press
      onPress={() => {
        haptic.press();
        onPress();
      }}
      sink={0.98}
      accessibilityLabel={`${title}. ${line}`}
      style={[styles.strip, { backgroundColor: fill }]}
    >
      <View style={styles.grow}>
        <Txt variant="heading" accessibilityRole="none" numberOfLines={2} style={{ color: ink }}>
          {title}
        </Txt>
        <Txt variant="label" weight="medium" style={{ color: ink }}>
          {line}
        </Txt>
      </View>
      <View style={[styles.go, { backgroundColor: ink }]}>
        <Icon name="arrow-right" size={22} strokeWidth={2.6} color={fill} />
      </View>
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
  const { fill, ink } = cloth.sky;
  return (
    <View style={[styles.guest, { backgroundColor: fill }]}>
      <Txt variant="hero" maxFontSizeMultiplier={1.2} style={{ color: ink }}>
        This spot is yours
      </Txt>
      <Txt weight="medium" style={{ color: ink }}>
        Log in to follow your orders, keep your addresses and pay from your wallet.
      </Txt>
      <View style={styles.actions}>
        <Button size="lg" full variant="accent" label="Log in" onPress={() => openSignInFromApp(router)} />
        <Press onPress={() => openSignUpFromApp(router)} accessibilityLabel="Create an account" style={styles.join}>
          <Txt variant="label" weight="bold" style={{ color: ink }}>
            Create an account
          </Txt>
        </Press>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  bar: { flexDirection: "row", alignItems: "center", gap: 10 },
  face: { marginRight: "auto" },
  grow: { flex: 1, minWidth: 0 },
  unverified: { flexDirection: "row", alignItems: "center", gap: 10, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 12 },
  strip: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 92, paddingLeft: 22, paddingRight: 18, paddingVertical: 18, borderRadius: radius.xl, borderCurve: "continuous" },
  go: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  guest: { gap: 10, padding: 24, paddingTop: 72, borderRadius: radius.xl, borderCurve: "continuous" },
  actions: { gap: 4, marginTop: 12 },
  join: { minHeight: 48, alignItems: "center", justifyContent: "center" },
});
