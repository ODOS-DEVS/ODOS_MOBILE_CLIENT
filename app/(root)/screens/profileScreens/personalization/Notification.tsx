import { SettingsPage, SettingsSection } from "@/components/account/SettingsPage";
import { ListRow, RowGroup, ToggleRow } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useProfileSwitch } from "@/hooks/useProfileSwitch";
import { useVendorQuickAccess } from "@/hooks/useVendorQuickAccess";
import type { AuthUser, ProfileUpdatePayload } from "@/types/auth";
import { router, type Href } from "expo-router";
import React from "react";
import { Linking, Platform } from "react-native";

type Switch = { key: keyof ProfileUpdatePayload; saved: (user: AuthUser) => boolean; title: string; description: string; seller?: boolean };

const SWITCHES: Switch[] = [
  {
    key: "vendorOrderNotifications",
    saved: (user) => user.vendor_order_notifications,
    title: "New order alerts",
    description: "Its own sound, and reminders until you pack the order",
    seller: true,
  },
  { key: "discountNotifications", saved: (user) => user.discount_notifications, title: "Deals and vouchers", description: "Sales and limited-time offers" },
  { key: "storeNotifications", saved: (user) => user.store_notifications, title: "Store messages", description: "Chats and store updates" },
  { key: "systemNotifications", saved: (user) => user.system_notifications, title: "System updates", description: "Security and account notices" },
  { key: "locationNotifications", saved: (user) => user.location_notifications, title: "Location alerts", description: "Delivery and location reminders" },
  { key: "locationUpdates", saved: (user) => user.location_updates, title: "Live location updates", description: "Smoother delivery tracking when enabled" },
];

export default function NotificationSettingsScreen() {
  const { user } = useAuth();
  const { isApprovedVendor } = useVendorQuickAccess();
  const { save, shown } = useProfileSwitch();
  const allowed = user ? shown("allowNotifications", user.allow_notifications) : false;
  const rows = SWITCHES.filter((row) => !row.seller || isApprovedVendor);

  return (
    <SettingsPage title="Notification settings">
      {user ? (
        <SettingsSection
          title="Push alerts"
          description="Order and account events are always in your notifications. These switches are for the alerts on your phone."
        >
          <RowGroup>
            <ToggleRow
              title="Allow notifications"
              description="Turn this off to hear nothing from ODOS on your phone"
              value={allowed}
              onChange={(next) => void save({ allowNotifications: next })}
              divider={allowed}
            />
            {allowed
              ? rows.map((row, index) => (
                  <ToggleRow
                    key={row.key}
                    title={row.title}
                    description={row.description}
                    value={shown(row.key, row.saved(user))}
                    onChange={(next) => void save({ [row.key]: next })}
                    divider={index < rows.length - 1}
                  />
                ))
              : null}
          </RowGroup>
          <RowGroup>
            {Platform.OS === "web" ? null : (
              <ListRow
                icon="settings"
                title="Your phone’s settings"
                description="Sound, badges, and whether ODOS may alert you at all"
                onPress={() => void Linking.openSettings()}
                divider
              />
            )}
            <ListRow icon="bell" title="See your notifications" onPress={() => router.push("/(root)/screens/Notification" as Href)} />
          </RowGroup>
        </SettingsSection>
      ) : null}
    </SettingsPage>
  );
}
