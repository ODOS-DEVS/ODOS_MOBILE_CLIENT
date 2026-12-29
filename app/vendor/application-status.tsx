import { SignInState } from "@/components/orders/SignInState";
import { Badge, Button, ErrorState, Notice, ScreenHeader, Txt } from "@/components/ui";
import { SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { FigureLine, SellerSection } from "@/components/vendor/SellerSection";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useVendorStore } from "@/stores/vendorStore";
import { sellerStatusCopy } from "@/utils/sellerStatus";
import { switchWorkspaceMode } from "@/utils/workspaceNavigation";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

const support = () =>
  router.push({ pathname: "/screens/support/chat", params: { subject: "My seller application", fallback: "/vendor/application-status" } } as never);

export default function VendorApplicationStatusScreen() {
  const { colors } = useTheme();
  const { refreshCurrentUser } = useAuth();
  const { isHydrating, session, user } = useVendorSession();
  const { error, hasLoadedVendorState, refreshVendorState, vendorApplication: application, vendorProfile, vendorStatus } = useVendorStore();
  const [refreshing, setRefreshing] = useState(false);
  const latest = useRef(session);
  useEffect(() => {
    latest.current = session;
  });
  const userId = user?.id;

  // Always asks: this page is opened to find out whether the answer has come.
  const load = useCallback(async () => {
    await refreshVendorState(latest.current, { force: true });
  }, [refreshVendorState]);
  useFocusEffect(
    useCallback(() => {
      if (userId) void load();
    }, [load, userId]),
  );
  const refresh = async () => {
    setRefreshing(true);
    // An approval changes what the account may open, not only this page.
    await Promise.all([load(), refreshCurrentUser().catch(() => null)]);
    setRefreshing(false);
  };

  const reason = vendorStatus === "rejected" || vendorStatus === "suspended" ? (application?.rejectionReason ?? vendorProfile?.rejectionReason ?? null) : null;
  const copy = sellerStatusCopy(vendorStatus, { reason, submittedAt: application?.submittedAt });

  let body: React.ReactNode;
  if (!user) {
    body = isHydrating ? <SellerSkeleton /> : <SignInState icon="store" title="Log in to see your application" message="It stays with your ODOS account." />;
  } else if (!hasLoadedVendorState) {
    body = <SellerSkeleton />;
  } else if (error && !application && !vendorProfile) {
    body = <ErrorState error={error} onRetry={() => void refresh()} retrying={refreshing} />;
  } else {
    body = (
      <SellerScroll onRefresh={() => void refresh()} isRefreshing={refreshing}>
        <View style={styles.top}>
          <View style={styles.badge}>
            <Badge label={copy.label} tone={copy.tone} />
          </View>
          <Txt variant="title" accessibilityRole="header">
            {copy.title}
          </Txt>
          {reason ? <Notice tone="danger" title="What ODOS said" message={reason} /> : null}
          <Txt color="muted">{copy.body}</Txt>
        </View>
        <View style={styles.actions}>
          {vendorStatus === "approved" ? <Button label="Open the Seller Center" size="lg" onPress={() => void switchWorkspaceMode("sell_only")} /> : null}
          {vendorStatus === "none" || vendorStatus === "rejected" ? (
            <Button label={vendorStatus === "none" ? "Start your application" : "Apply again"} variant="accent" size="lg" onPress={() => router.push("/vendor/apply")} />
          ) : null}
          {vendorStatus !== "none" && vendorStatus !== "approved" ? <Button label="Contact support" icon="headphones" variant="outline" size="lg" onPress={support} /> : null}
        </View>
        {application ? (
          <SellerSection title="What you sent" gap={0}>
            <FigureLine label="Business name" value={application.businessName} />
            <FigureLine label={application.offerings.includes("products") ? "Store name" : "Trading name"} value={application.storeName} />
            <FigureLine label="What you do" value={application.offerings.length > 1 ? "Products and services" : application.offerings[0] === "services" ? "Services" : "Products"} />
            <FigureLine label={application.offerings.includes("products") ? "Category" : "Main trade"} value={application.businessCategory} />
            <FigureLine label="Where you are" value={[application.city, application.region].filter(Boolean).join(", ")} />
            <FigureLine label="Phone" value={application.phoneNumber} last />
          </SellerSection>
        ) : null}
      </SellerScroll>
    );
  }
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Your application" />
      {body}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { gap: 10, paddingTop: 8 },
  badge: { flexDirection: "row" },
  actions: { gap: 10 },
});
