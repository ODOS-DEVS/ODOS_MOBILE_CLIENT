import { Button, ListRow, RowGroup, ToggleRow, Txt } from "@/components/ui";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { switchWorkspaceMode } from "@/utils/workspaceNavigation";
import { router, type Href } from "expo-router";
import React, { useState } from "react";

type Alert = "orders" | "inventory" | "reviews" | "payouts";

const ALERTS: { key: Alert; title: string; description: string }[] = [
  { key: "orders", title: "Orders and reminders", description: "New orders, and nudges about ones you haven’t fulfilled." },
  { key: "inventory", title: "Inventory", description: "Low-stock and out-of-stock warnings." },
  { key: "reviews", title: "Reviews", description: "When a customer reviews one of your products." },
  { key: "payouts", title: "Payouts", description: "Withdrawal approvals and payout status." },
];

const go = (href: Href | string) => router.push(href as never);

export default function VendorSettingsScreen() {
  const { user, updateProfile } = useAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  // What the switch shows while its save is on the way.
  const [pending, setPending] = useState<Partial<Record<Alert, boolean>>>({});
  if (!user) return <SellerScreen title="Settings" />;

  const saved: Record<Alert, boolean> = {
    orders: user.vendor_notify_orders ?? user.vendor_order_notifications,
    inventory: user.vendor_notify_inventory,
    reviews: user.vendor_notify_reviews,
    payouts: user.vendor_notify_payouts,
  };
  const save = async (key: Alert, value: boolean) => {
    setPending({ [key]: value });
    const result = await updateProfile({
      // Left out, these three are saved as empty.
      gender: user.gender,
      city: user.city,
      region: user.region,
      ...(key === "orders"
        ? { vendorNotifyOrders: value, vendorOrderNotifications: value }
        : key === "inventory"
          ? { vendorNotifyInventory: value }
          : key === "reviews"
            ? { vendorNotifyReviews: value }
            : { vendorNotifyPayouts: value }),
    });
    setPending({});
    if (result.success) showSuccessToast("Alert preferences saved");
    else showErrorToast(result.message || "We couldn’t save that preference. Try again.");
  };

  return (
    <SellerScreen title="Settings">
      <SellerScroll>
        <SellerSection title="Seller alerts" description="What ODOS tells you about your store.">
          <RowGroup>
            {ALERTS.map(({ key, title, description }, index) => (
              <ToggleRow
                key={key}
                title={title}
                description={description}
                value={pending[key] ?? saved[key]}
                disabled={Object.keys(pending).length > 0}
                divider={index < ALERTS.length - 1}
                onChange={(value) => void save(key, value)}
              />
            ))}
          </RowGroup>
          <RowGroup>
            <ListRow icon="bell" title="Notifications on this phone" onPress={() => go("/(root)/screens/profileScreens/personalization/Notification")} />
          </RowGroup>
        </SellerSection>
        <SellerSection title="Account" description="Your name, password and personal details live on your shopper account. It is the same login.">
          <RowGroup>
            <ListRow icon="user" title={user.full_name} description={user.email} divider onPress={() => go("/(root)/screens/profileScreens/CustomerProfile")} />
            <ListRow icon="store" title="Store profile" divider onPress={() => go("/vendor/store")} />
            <ListRow icon="file-text" title="Your application" divider onPress={() => go("/vendor/application-status")} />
            <ListRow
              icon="headphones"
              title="Message ODOS"
              onPress={() => router.push({ pathname: "/screens/support/chat", params: { subject: "Seller operations support", fallback: "/vendor/settings" } } as never)}
            />
          </RowGroup>
        </SellerSection>
        <SellerSection title="Leaving the Seller Center">
          <Txt color="muted">Switch back to shopping any time. It is the same account.</Txt>
          <Button label="Back to shopping" icon="shopping-bag" variant="outline" onPress={() => void switchWorkspaceMode("shop_and_sell")} />
        </SellerSection>
      </SellerScroll>
    </SellerScreen>
  );
}
