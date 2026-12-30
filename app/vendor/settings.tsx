import { Button, ListRow, ToggleRow, Txt, type IconName } from "@/components/ui";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { switchWorkspaceMode } from "@/utils/workspaceNavigation";
import { router, type Href } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

type Alert = "orders" | "inventory" | "reviews" | "payouts";

const ALERTS: { key: Alert; icon: IconName; title: string; description: string }[] = [
  { key: "orders", icon: "shopping-bag", title: "Orders", description: "New ones, and any still waiting for you." },
  { key: "inventory", icon: "boxes", title: "Stock", description: "When something runs low or runs out." },
  { key: "reviews", icon: "star", title: "Reviews", description: "When a customer reviews a product." },
  { key: "payouts", icon: "banknote", title: "Payouts", description: "When a withdrawal is approved or paid." },
];

const go = (href: Href | string) => router.push(href as never);

export default function VendorSettingsScreen() {
  const { user, updateProfile } = useAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  // What the switch shows while its save is on the way.
  const [pending, setPending] = useState<Partial<Record<Alert, boolean>>>({});
  if (!user) return <SellerScreen />;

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
    <SellerScreen>
      <SellerScroll>
        <Txt variant="title">Settings</Txt>
        <SellerSection title="Tell me about" gap={4}>
          <View style={styles.flush}>
            {ALERTS.map(({ key, icon, title, description }) => (
              <ToggleRow
                key={key}
                icon={icon}
                title={title}
                description={description}
                value={pending[key] ?? saved[key]}
                disabled={Object.keys(pending).length > 0}
                onChange={(value) => void save(key, value)}
              />
            ))}
            <ListRow icon="bell" title="Sounds and pop-ups on this phone" onPress={() => go("/(root)/screens/profileScreens/personalization/Notification")} />
          </View>
        </SellerSection>
        <SellerSection title="Your business" gap={4}>
          <View style={styles.flush}>
            <ListRow icon="store" title="Shop page" description="Name, photos, hours and contacts" onPress={() => go("/vendor/store")} />
            <ListRow icon="file-text" title="Your application" onPress={() => go("/vendor/application-status")} />
            <ListRow icon="user" title={user.full_name} description="Your own details and password, the same as when you shop" onPress={() => go("/(root)/screens/profileScreens/CustomerProfile")} />
            <ListRow
              icon="headphones"
              title="Message ODOS"
              onPress={() => router.push({ pathname: "/screens/support/chat", params: { subject: "Seller operations support", fallback: "/vendor/settings" } } as never)}
            />
          </View>
        </SellerSection>
        <Button label="Go back to shopping" icon="shopping-bag" variant="outline" size="lg" full onPress={() => void switchWorkspaceMode("shop_and_sell")} />
      </SellerScroll>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({ flush: { marginHorizontal: -16 } });
