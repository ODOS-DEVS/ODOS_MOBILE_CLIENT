import { TabBar, type TabItem } from "@/components/navigation/TabBar";
import { TabBarMetricsProvider } from "@/components/navigation/TabBarMetricsContext";
import { haptic } from "@/components/ui/haptics";
import UserAvatar from "@/components/UserAvatar";
import { useAuth } from "@/context/AuthContext";
import { useCart } from "@/context/CartContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useChatInbox } from "@/hooks/useChatInbox";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorQuickAccess } from "@/hooks/useVendorQuickAccess";
import { useVendorSession } from "@/hooks/useVendorSession";
import { getServiceWork } from "@/services/sellerInsightsService";
import { useStoreStore } from "@/stores/storeStore";
import { useWorkspaceModeStore } from "@/stores/workspaceModeStore";
import { toggleWorkspaceMode } from "@/utils/workspaceNavigation";
import { Tabs, useSegments } from "expo-router";
import React, { useCallback, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SELLER_TABS = new Set(["vendor", "seller-orders", "seller-products", "seller-inventory", "seller-bookings", "seller-services"]);

/** The person's own photo as their tab. */
function AccountFace({ focused }: { focused: boolean }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  return (
    <View style={[styles.ring, { borderColor: focused ? colors.accent : "transparent" }]}>
      <UserAvatar avatarUrl={user?.avatar_url} size={20} />
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { user, accessToken } = useAuth();
  const { cartItemCount } = useCart();
  const { unreadCount } = useChatInbox();
  const { showToast } = useToast();
  const { isApprovedVendor, storeLabel, pendingOrders } = useVendorQuickAccess();
  const mode = useWorkspaceModeStore((state) => state.mode);
  const hydrated = useWorkspaceModeStore((state) => state.hydrated);
  const selling = hydrated && isApprovedVendor && mode === "sell_only";
  const offerings = useStoreStore((state) => state.storeProfile?.offerings);
  const fetchStoreProfile = useStoreStore((state) => state.fetchStoreProfile);
  const { session } = useVendorSession();
  // The three middle tabs depend on what the shop offers, whichever seller page opens first.
  useEffect(() => {
    if (selling && !offerings) void fetchStoreProfile(session);
  }, [fetchStoreProfile, offerings, selling, session]);
  const offersServices = Boolean(offerings?.includes("services"));
  const sellsProducts = !offerings || offerings.includes("products");
  const bookings = useSellerQuery(selling && offersServices ? "service-work" : null, getServiceWork);

  // A seller page can be opened from a notice or a link while the bar shows the
  // shop's tabs, and the other way round. The bar follows the page.
  const segments = useSegments() as string[];
  const tab = segments[1] === "(tabs)" ? (segments[2] ?? "index") : null;
  const setMode = useWorkspaceModeStore((state) => state.setMode);
  const lastTab = useRef<string | null>(null);
  const ready = hydrated && isApprovedVendor;
  useEffect(() => {
    if (!tab || !ready) return;
    const moved = lastTab.current !== null && lastTab.current !== tab;
    lastTab.current = tab;
    if (SELLER_TABS.has(tab)) void setMode("sell_only");
    else if (moved && tab !== "profile") void setMode("shop_and_sell");
  }, [ready, setMode, tab]);

  const switchSide = useCallback(async () => {
    haptic.press();
    const next = await toggleWorkspaceMode();
    showToast(next === "sell_only" ? `Switched to ${storeLabel}` : "Switched to shopping", "success");
  }, [showToast, storeLabel]);

  const account: TabItem = {
    name: "profile",
    title: selling ? "Business" : accessToken ? "Account" : "Log in",
    icon: "user",
    face: user?.avatar_url ? (focused) => <AccountFace focused={focused} /> : undefined,
    // Chats open from this page, so their count sits on its tab.
    count: selling ? 0 : unreadCount,
    countLabel: `${unreadCount} unread ${unreadCount === 1 ? "message" : "messages"}`,
    // Sellers switch between buying and selling with two quick taps.
    onDoubleTap: isApprovedVendor ? () => void switchSide() : undefined,
  };

  const orders: TabItem = {
    name: "seller-orders",
    title: "Orders",
    icon: "receipt-text",
    count: pendingOrders,
    countLabel: `${pendingOrders} open ${pendingOrders === 1 ? "order" : "orders"}`,
  };
  const waiting = bookings.data?.awaitingAnswer ?? 0;
  const bookingsTab: TabItem = {
    name: "seller-bookings",
    title: "Bookings",
    icon: "calendar",
    count: waiting,
    countLabel: `${waiting} waiting for an answer`,
  };
  const products: TabItem = { name: "seller-products", title: "Products", icon: "package" };
  // The three tabs between Home and Business follow what the business offers.
  const work: TabItem[] = !offersServices
    ? [orders, products, { name: "seller-inventory", title: "Inventory", icon: "layers" }]
    : sellsProducts
      ? [orders, bookingsTab, products]
      : [bookingsTab, { name: "seller-services", title: "Services", icon: "wrench" }];

  const items: TabItem[] = selling
    ? [{ name: "vendor", title: "Home", icon: "house" }, ...work, account]
    : [
        { name: "index", title: "Home", icon: "house" },
        { name: "category", title: "Categories", icon: "layout-grid" },
        { name: "search", title: "Search", icon: "search" },
        {
          name: "cart",
          title: "Cart",
          icon: "shopping-bag",
          count: cartItemCount,
          countLabel: `${cartItemCount} ${cartItemCount === 1 ? "item" : "items"}`,
        },
        account,
      ];

  return (
    <TabBarMetricsProvider bottomInset={insets.bottom}>
      <Tabs
        detachInactiveScreens={false}
        screenOptions={{ headerShown: false, freezeOnBlur: false, lazy: true }}
        tabBar={(props) => <TabBar {...props} items={items} />}
      >
        <Tabs.Screen name="index" options={{ title: "Home" }} />
        <Tabs.Screen name="category" options={{ title: "Categories" }} />
        <Tabs.Screen name="search" options={{ title: "Search" }} />
        <Tabs.Screen name="cart" options={{ title: "Cart" }} />
        <Tabs.Screen name="wishlist" options={{ title: "Wishlist" }} />
        <Tabs.Screen name="vendor" options={{ title: "Home" }} />
        <Tabs.Screen name="seller-orders" options={{ title: "Orders" }} />
        <Tabs.Screen name="seller-products" options={{ title: "Products" }} />
        <Tabs.Screen name="seller-inventory" options={{ title: "Inventory" }} />
        <Tabs.Screen name="seller-bookings" options={{ title: "Bookings" }} />
        <Tabs.Screen name="seller-services" options={{ title: "Services" }} />
        <Tabs.Screen name="profile" options={{ title: "Account" }} />
      </Tabs>
    </TabBarMetricsProvider>
  );
}

const styles = StyleSheet.create({
  ring: { borderWidth: 1.5, borderRadius: 12, padding: 0.5 },
});
