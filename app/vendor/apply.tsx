import { SignInState } from "@/components/orders/SignInState";
import { ScreenHeader } from "@/components/ui";
import { ApplicationForm } from "@/components/vendor/application/ApplicationForm";
import { SellerSkeleton } from "@/components/vendor/SellerScreen";
import { useTheme } from "@/context/ThemeContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { useVendorStore } from "@/stores/vendorStore";
import { Redirect } from "expo-router";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

/** The way in to selling. Someone with an application under way is shown that instead of a second form. */
export default function VendorApplyScreen() {
  const { colors } = useTheme();
  const { isHydrating, session, user } = useVendorSession();
  const { vendorApplication, vendorStatus, refreshVendorState } = useVendorStore();
  const [asked, setAsked] = useState(false);
  // Sending the application changes the status under the form, which leaves by itself.
  const [filling, setFilling] = useState(false);

  useEffect(() => {
    if (!user) return;
    let here = true;
    void refreshVendorState(session, { force: true }).finally(() => here && setAsked(true));
    return () => {
      here = false;
    };
    // Once for each person, not on every refresh of their token.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const open = vendorStatus === "none" || vendorStatus === "rejected";
  if (asked && open && !filling) setFilling(true);

  if (user && filling) return <ApplicationForm previous={vendorStatus === "rejected" ? vendorApplication : null} />;
  if (user && asked && !open) return <Redirect href="/vendor/application-status" />;
  return (
    <View style={[styles.fill, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Sell on ODOS" />
      {user || isHydrating ? <SellerSkeleton /> : <SignInState icon="store" title="Log in to start selling" message="Your store runs from your ODOS account, so you apply from there." />}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
