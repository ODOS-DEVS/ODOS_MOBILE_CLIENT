import { SignInState } from "@/components/orders/SignInState";
import { BottomBar, Button, ErrorState, Icon, ScreenHeader, Txt } from "@/components/ui";
import { SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { FigureLine, SellerSection, StateCard } from "@/components/vendor/SellerSection";
import { useAuth } from "@/context/AuthContext";
import { CONNECTION_RESUMED, useRealtime } from "@/context/RealtimeContext";
import { useTheme } from "@/context/ThemeContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useVendorStore } from "@/stores/vendorStore";
import { longDay } from "@/utils/sellerFigures";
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
  const { subscribe } = useRealtime();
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
  // The answer may come while they are looking.
  useEffect(() => {
    if (!userId) return;
    const stops = ["account.updated", CONNECTION_RESUMED].map((event) => subscribe(event, () => void load()));
    return () => stops.forEach((stop) => stop());
  }, [load, subscribe, userId]);
  const refresh = async () => {
    setRefreshing(true);
    // An approval changes what the account may open, not only this page.
    await Promise.all([load(), refreshCurrentUser().catch(() => null)]);
    setRefreshing(false);
  };

  const reason = vendorStatus === "rejected" || vendorStatus === "suspended" ? (application?.rejectionReason ?? vendorProfile?.rejectionReason ?? null) : null;
  const copy = sellerStatusCopy(vendorStatus, { reason, submittedAt: application?.submittedAt, offerings: application?.offerings });

  const waiting = vendorStatus === "pending" || vendorStatus === "under_review";
  const ready = Boolean(user && hasLoadedVendorState && !(error && !application && !vendorProfile));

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
        <StateCard note={copy.label} noteTone={reason ? "danger" : "muted"} title={copy.title} body={reason ? `ODOS said: ${reason}` : copy.body} />
        {reason ? <Txt variant="label" weight="regular" color="muted">{copy.body}</Txt> : null}
        {waiting ? <Road sentAt={application?.submittedAt} /> : null}
        {vendorStatus === "none" ? (
          <SellerSection title="Have these ready" gap={0}>
            <FigureLine label="Your Ghana Card number" value="Needed" />
            <FigureLine label="Your address or a landmark" value="If you have a place" />
            <FigureLine label="A business certificate" value="If you have one" />
            <FigureLine label="A logo and photos" value="Can come later" last />
          </SellerSection>
        ) : null}
        {application ? (
          <SellerSection title="What you sent" gap={0}>
            <FigureLine label="Business name" value={application.businessName} />
            <FigureLine label={application.offerings.includes("products") ? "Shop name" : "Trading name"} value={application.storeName} />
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
      <View style={styles.fill}>{body}</View>
      {ready ? (
        <BottomBar>
          {vendorStatus === "approved" ? (
            <Button label="Open your shop" variant="accent" size="lg" onPress={() => void switchWorkspaceMode("sell_only")} style={styles.fill} />
          ) : vendorStatus === "none" || vendorStatus === "rejected" ? (
            <Button label={vendorStatus === "none" ? "Start your application" : "Fix it and send again"} variant="accent" size="lg" onPress={() => router.push("/vendor/apply")} style={styles.fill} />
          ) : (
            <Button label="Message ODOS" icon="headphones" variant="outline" size="lg" onPress={support} style={styles.fill} />
          )}
        </BottomBar>
      ) : null}
    </View>
  );
}

/** What has happened and what comes next, while ODOS reads the application. */
function Road({ sentAt }: { sentAt?: string | null }) {
  const { colors } = useTheme();
  const stops = [
    { title: "You sent it", line: sentAt ? longDay(sentAt) : null, done: true },
    { title: "ODOS is checking it", line: "Your business details and certificate", done: false },
    { title: "Your shop opens", line: "We email you the moment it’s decided", done: false },
  ];
  return (
    <View>
      {stops.map((stop, index) => (
        <View key={stop.title} style={styles.stop}>
          <View style={styles.rail}>
            <View style={[styles.mark, { backgroundColor: stop.done ? colors.foreground : index === 1 ? colors.accent : colors.surfaceMuted }]}>
              {stop.done ? <Icon name="check" size={14} strokeWidth={3} color={colors.background} /> : null}
            </View>
            {index < stops.length - 1 ? <View style={[styles.line, { backgroundColor: stop.done ? colors.foreground : colors.line }]} /> : null}
          </View>
          <View style={styles.words}>
            <Txt variant="label" color={index === 2 ? "muted" : "foreground"}>
              {stop.title}
            </Txt>
            {stop.line ? (
              <Txt variant="small" color="muted">
                {stop.line}
              </Txt>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  stop: { flexDirection: "row", gap: 14 },
  rail: { alignItems: "center", width: 22 },
  mark: { width: 22, height: 22, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  line: { width: 2, flex: 1, minHeight: 20 },
  words: { flex: 1, gap: 2, paddingTop: 1, paddingBottom: 18 },
});
