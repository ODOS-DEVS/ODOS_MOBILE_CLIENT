import { SignInState } from "@/components/orders/SignInState";
import KeyboardAwareScreen from "@/components/layout/KeyboardAwareScreen";
import { useOptionalTabBarContentInset } from "@/components/navigation/TabBarMetricsContext";
import { Button, EmptyState, RowSkeleton, ScreenHeader, Skeleton, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { useRequireVendor } from "@/hooks/useRequireVendor";
import { useStoreStore } from "@/stores/storeStore";
import { useResponsive } from "@/styles/responsive";
import type { BusinessOffering } from "@/types/store";
import { router } from "expo-router";
import React, { useEffect } from "react";
import { RefreshControl, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type SellerScreenProps = {
  title?: string;
  subtitle?: string;
  actions?: React.ReactNode;
  /** The business this page belongs to. A shop without it gets an explanation instead. */
  requires?: BusinessOffering;
  /** One of the five tabs: no back button, and room for the floating bar. */
  tab?: boolean;
  onBack?: () => void;
  children?: React.ReactNode;
  /** Sits under the page, such as a `BottomBar`. */
  footer?: React.ReactNode;
};

/**
 * The frame of every seller page: who may open it, its header, and its loading
 * shape while that is being worked out.
 */
export function SellerScreen({ title, subtitle, actions, requires, tab = false, onBack, children, footer }: SellerScreenProps) {
  const { colors } = useTheme();
  const { top } = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { hasVendorAccess, isCheckingVendorAccess, session, user } = useRequireVendor();
  const store = useStoreStore((state) => state.storeProfile);
  const fetchStoreProfile = useStoreStore((state) => state.fetchStoreProfile);

  useEffect(() => {
    if (hasVendorAccess && !store) void fetchStoreProfile(session);
  }, [fetchStoreProfile, hasVendorAccess, session, store]);

  const refused = Boolean(requires && store && !store.offerings.includes(requires));

  const shown = hasVendorAccess && !refused ? actions : undefined;
  let body: React.ReactNode = null;
  if (hasVendorAccess) body = refused ? <NotOffered requires={requires!} /> : children;
  else if (isCheckingVendorAccess) body = <SellerSkeleton />;
  else if (!user) body = <SignInState icon="store" title="Log in to open your store" message="Your store runs from your ODOS account." />;

  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      {!tab ? (
        <ScreenHeader title={title} subtitle={subtitle} onBack={onBack} actions={shown} />
      ) : title ? (
        <View style={[styles.tabHead, { paddingTop: top + 8, paddingHorizontal: horizontalPadding }]}>
          <View style={styles.tabName}>
            <Txt variant="title" numberOfLines={1} adjustsFontSizeToFit>
              {title}
            </Txt>
            {subtitle ? (
              <Txt variant="small" color="muted" numberOfLines={1}>
                {subtitle}
              </Txt>
            ) : null}
          </View>
          {shown}
        </View>
      ) : null}
      <View style={styles.fill}>{body}</View>
      {hasVendorAccess && !refused ? footer : null}
    </View>
  );
}

/** A link or an old bookmark can still land here, so say what is going on and give the way in. */
function NotOffered({ requires }: { requires: BusinessOffering }) {
  if (requires === "services") {
    return (
      <EmptyState
        icon="wrench"
        title="Your business doesn’t offer services yet"
        message="Your service listings and bookings live here. Switch services on to start listing the work you do."
        action={{ label: "Start offering services", onPress: () => router.replace("/vendor/services" as never) }}
        style={styles.center}
      />
    );
  }
  return (
    <EmptyState
      icon="package"
      title="Your business doesn’t sell products"
      message="Your shop is approved for services only, so there are no products, stock or orders here. To sell products as well, ask ODOS support to review your shop."
      action={{
        label: "Ask ODOS support",
        onPress: () => router.push({ pathname: "/screens/support/chat", params: { subject: "Selling products" } } as never),
      }}
      style={styles.center}
    />
  );
}

export function SellerSkeleton({ rows = 6 }: { rows?: number }) {
  const { horizontalPadding } = useResponsive();
  return (
    <View style={{ paddingHorizontal: horizontalPadding, paddingTop: 12, gap: 18 }}>
      <Skeleton height={28} width="55%" />
      {Array.from({ length: rows }, (_, row) => (
        <RowSkeleton key={row} />
      ))}
    </View>
  );
}

/** The scrolling part of a seller page, no wider than reads well on a tablet. */
export function SellerScroll({
  children,
  onRefresh,
  isRefreshing = false,
  gap = 28,
  style,
}: {
  children: React.ReactNode;
  onRefresh?: () => void;
  isRefreshing?: boolean;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const bottom = useSellerBottom();
  return (
    <KeyboardAwareScreen
      showsVerticalScrollIndicator={false}
      refreshControl={
        onRefresh ? <RefreshControl refreshing={isRefreshing} onRefresh={onRefresh} tintColor={colors.muted} colors={[colors.accent]} /> : undefined
      }
      contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingTop: 8, paddingBottom: bottom }}
    >
      <View style={[styles.column, { gap }, style]}>{children}</View>
    </KeyboardAwareScreen>
  );
}

/** Room under the last row: the floating tab bar on a tab, the home indicator elsewhere. */
export function useSellerBottom() {
  const tabs = useOptionalTabBarContentInset();
  const { bottom } = useSafeAreaInsets();
  return tabs > 0 ? tabs + 12 : bottom + 32;
}

export function SaveButton({ label, saving, onPress, disabled }: { label: string; saving: boolean; onPress: () => void; disabled?: boolean }) {
  return <Button label={label} variant="accent" size="lg" loading={saving} disabled={disabled} onPress={onPress} style={styles.fill} />;
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tabHead: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 64, paddingBottom: 8 },
  tabName: { flex: 1, minWidth: 0 },
  center: { flex: 1, justifyContent: "center", paddingHorizontal: 24 },
  column: { width: "100%", maxWidth: 720, alignSelf: "center" },
});
