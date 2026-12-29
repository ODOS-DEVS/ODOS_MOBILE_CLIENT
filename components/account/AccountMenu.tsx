import { CountBadge, ListRow, RowGroup, Txt, type BadgeTone, type IconName } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useChatInbox } from "@/hooks/useChatInbox";
import { useVendorQuickAccess } from "@/hooks/useVendorQuickAccess";
import { router, type Href } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const S = "/(root)/screens";
const P = `${S}/profileScreens`;

type Row = {
  icon: IconName;
  label: string;
  href: string;
  value?: string;
  count?: number;
  badge?: { label: string; tone: BadgeTone };
};
type Group = { label: string; rows: Row[] };

/** Where the application to sell has got to. */
function sellRow(status: string): Row {
  const row = { icon: "store" as IconName, label: "Sell on ODOS", href: "/vendor/application-status" };
  if (status === "pending" || status === "under_review") return { ...row, badge: { label: "In review", tone: "neutral" } };
  if (status === "rejected") return { ...row, badge: { label: "Needs changes", tone: "warning" } };
  if (status === "suspended") return { ...row, badge: { label: "Suspended", tone: "danger" } };
  return { ...row, href: "/vendor/apply" };
}

const HELP: Group = {
  label: "Help",
  rows: [
    { icon: "life-buoy", label: "Help and support", href: `${P}/helpAndSupport/GetHelp` },
    { icon: "sparkles", label: "ODOS Assistant", href: `${S}/assistant` },
    { icon: "book-open", label: "Guides", href: `${P}/helpAndSupport/Resources` },
    { icon: "file-text", label: "Terms and policies", href: `${P}/helpAndSupport/LegalPolicy` },
  ],
};

function useGroups(): Group[] {
  const { user } = useAuth();
  const { preference } = useTheme();
  const { unreadCount } = useChatInbox();
  const { vendorStatus, isApprovedVendor } = useVendorQuickAccess();
  const appearance: Row = {
    icon: "moon",
    label: "Appearance",
    href: `${P}/personalization/Appearance`,
    value: preference === "system" ? "Same as phone" : preference === "dark" ? "Dark" : "Light",
  };
  if (!user) return [HELP, { label: "Settings", rows: [appearance] }];

  return [
    {
      label: "Shopping",
      rows: [
        { icon: "package", label: "Orders", href: `${P}/orders` },
        { icon: "calendar", label: "Bookings", href: `${S}/services/bookings` },
        { icon: "file-text", label: "Quotes", href: `${S}/services/quotes` },
        { icon: "undo-2", label: "Returns", href: `${P}/Account/Returns` },
        { icon: "star-outline", label: "Reviews", href: `${P}/Account/Reviews` },
        { icon: "handshake", label: "Negotiations", href: `${S}/negotiations` },
        { icon: "heart-outline", label: "Wishlist", href: "/(root)/(tabs)/wishlist" },
        { icon: "store", label: "Saved stores", href: `${S}/saved-stores` },
        { icon: "bell-ring", label: "Saved searches and alerts", href: `${S}/saved-searches` },
      ],
    },
    {
      label: "Money",
      rows: [
        { icon: "credit-card", label: "Payment methods", href: `${P}/Account/Wallet?tab=methods` },
        { icon: "ticket", label: "Vouchers", href: `${P}/Account/Vouchers` },
      ],
    },
    {
      label: "Activity",
      rows: [
        { icon: "message-circle", label: "Chats", href: `${P}/Account/Chats`, count: unreadCount },
        { icon: "bell", label: "Notifications", href: `${S}/Notification` },
      ],
    },
    {
      label: "Settings",
      rows: [
        { icon: "user", label: "Profile", href: `${P}/CustomerProfile` },
        { icon: "map-pin", label: "Addresses", href: `${P}/Account/Addresses` },
        { icon: "sliders-horizontal", label: "Notification settings", href: `${P}/personalization/Notification` },
        { icon: "shield-check", label: "Privacy and security", href: `${P}/personalization/Preferences` },
        appearance,
        ...(isApprovedVendor ? [] : [sellRow(vendorStatus)]),
      ],
    },
    HELP,
  ];
}

/** The rest of the account, in the website's groups and names. */
export function AccountMenu({ only }: { only?: string[] }) {
  const groups = useGroups().filter((group) => !only || only.includes(group.label));
  return (
    <View style={styles.groups}>
      {groups.map((group) => (
        <View key={group.label} style={styles.group}>
          <Txt variant="label" color="muted" accessibilityRole="header">
            {group.label}
          </Txt>
          <RowGroup>
            {group.rows.map((row, index) => (
              <ListRow
                key={row.href + row.label}
                icon={row.icon}
                title={row.label}
                value={row.value}
                badge={row.badge}
                divider={index < group.rows.length - 1}
                trailing={row.count ? <CountBadge count={row.count} /> : undefined}
                accessibilityLabel={row.count ? `${row.label}, ${row.count} unread` : undefined}
                onPress={() => router.push(row.href as Href)}
              />
            ))}
          </RowGroup>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  groups: { gap: 24 },
  group: { gap: 8 },
});
