import { CountBadge, haptic, Icon, ListRow, Press, RowGroup, Segmented, Sheet, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useChatInbox } from "@/hooks/useChatInbox";
import { useLogOut } from "@/hooks/useLogOut";
import { router, type Href } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

const S = "/(root)/screens";
const P = `${S}/profileScreens`;

type Row = { icon: IconName; label: string; href: string };

const LATER: Row[] = [
  { icon: "calendar", label: "Bookings", href: `${S}/services/bookings` },
  { icon: "undo-2", label: "Returns", href: `${P}/Account/Returns` },
  { icon: "star-outline", label: "Reviews", href: `${P}/Account/Reviews` },
];
/** Kept in a sheet: wanted now and then, by some people. */
const MORE: Row[] = [
  { icon: "handshake", label: "Price offers", href: `${S}/negotiations` },
  { icon: "file-text", label: "Quotes for services", href: `${S}/services/quotes` },
  { icon: "store", label: "Saved stores", href: `${S}/saved-stores` },
  { icon: "bell-ring", label: "Saved searches and price alerts", href: `${S}/saved-searches` },
];
const MINE: Row[] = [
  { icon: "map-pin", label: "Addresses", href: `${P}/Account/Addresses` },
  { icon: "life-buoy", label: "Help", href: `${P}/helpAndSupport/GetHelp` },
];

const go = (href: string) => router.push(href as Href);

function Rows({ rows, more, onGo = go }: { rows: Row[]; more?: React.ReactNode; onGo?: (href: string) => void }) {
  return (
    <RowGroup soft>
      {rows.map((row, index) => (
        <ListRow key={row.href} icon={row.icon} title={row.label} divider={Boolean(more) || index < rows.length - 1} onPress={() => onGo(row.href)} />
      ))}
      {more}
    </RowGroup>
  );
}

/** What people come back for, a thumb's width each. */
export function QuickTiles() {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  const { unreadCount } = useChatInbox();
  const tiles: (Row & { count?: number })[] = [
    { icon: "package", label: "Orders", href: `${P}/orders` },
    { icon: "message-circle", label: "Messages", href: `${P}/Account/Chats`, count: unreadCount },
    { icon: "heart", label: "Saved", href: "/(root)/(tabs)/wishlist" },
    { icon: "ticket", label: "Vouchers", href: `${P}/Account/Vouchers` },
  ];
  return (
    <View style={styles.tiles}>
      {tiles.map((tile) => (
        <Press
          key={tile.label}
          onPress={() => {
            haptic.tap();
            go(tile.href);
          }}
          sink={0.93}
          accessibilityLabel={tile.count ? `${tile.label}, ${tile.count} unread` : tile.label}
          style={[styles.tile, { backgroundColor: colors.surfaceMuted, flexBasis: fontScale > 1.2 ? "40%" : 0 }]}
        >
          <View>
            <Icon name={tile.icon} size={25} filled={false} strokeWidth={2.2} color={colors.foreground} />
            <CountBadge count={tile.count ?? 0} style={styles.count} />
          </View>
          <Txt variant="caption" weight="bold" numberOfLines={1} maxFontSizeMultiplier={1.5}>
            {tile.label}
          </Txt>
        </Press>
      ))}
    </View>
  );
}

/** The rest of a shopper's things, in as few rows as it takes. */
export function AccountMenu() {
  const [more, setMore] = useState(false);
  return (
    <View style={styles.groups}>
      <Rows rows={LATER} more={<ListRow icon="ellipsis" title="More" onPress={() => setMore(true)} />} />
      <Rows rows={MINE} />
      <Sheet open={more} onClose={() => setMore(false)} title="More of your things">
        <Rows
          rows={MORE}
          onGo={(href) => {
            setMore(false);
            go(href);
          }}
        />
      </Sheet>
    </View>
  );
}

/** Light, dark, or whatever the phone does. */
export function ThemeChoice() {
  const { preference, choosePreference } = useTheme();
  return (
    <View style={styles.theme}>
      <Txt variant="label">How ODOS looks</Txt>
      <Segmented
        value={preference}
        onChange={(next) => void choosePreference(next)}
        options={[
          { value: "system", label: "Same as phone" },
          { value: "light", label: "Light" },
          { value: "dark", label: "Dark" },
        ]}
      />
    </View>
  );
}

const SETTINGS: Row[] = [
  { icon: "user", label: "Your details", href: `${P}/CustomerProfile` },
  { icon: "bell", label: "Notifications", href: `${P}/personalization/Notification` },
  { icon: "shield-check", label: "Privacy and security", href: `${P}/personalization/Preferences` },
  { icon: "file-text", label: "Terms and policies", href: `${P}/helpAndSupport/LegalPolicy` },
];

/** Every setting, one tap from the top of the page. */
export function SettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const leave = (href: string) => {
    onClose();
    go(href);
  };
  return (
    <Sheet open={open} onClose={onClose} title="Settings">
      <ThemeChoice />
      <Rows rows={SETTINGS} onGo={leave} />
      <RowGroup soft>
        <ListRow icon="trash-2" title="Delete account" destructive onPress={() => leave(`${P}/Account/DeleteAccount`)} />
      </RowGroup>
    </Sheet>
  );
}

/** The very end of the page, for both sides of the app. */
export function LogOutRow() {
  const { user } = useAuth();
  const { logOut } = useLogOut();
  if (!user) return null;
  return (
    <Press onPress={() => void logOut()} accessibilityLabel="Log out" style={styles.out}>
      <Txt variant="label" weight="bold">
        Log out
      </Txt>
      <Txt variant="small" color="muted" numberOfLines={1}>
        {user.email}
      </Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  groups: { gap: 12 },
  tiles: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tile: { flexGrow: 1, minWidth: 0, minHeight: 88, alignItems: "center", justifyContent: "center", gap: 9, borderRadius: radius.lg, borderCurve: "continuous", paddingHorizontal: 4, paddingVertical: 14 },
  count: { position: "absolute", top: -7, left: 15 },
  theme: { gap: 10 },
  out: { minHeight: 56, alignItems: "center", justifyContent: "center", gap: 2 },
});
