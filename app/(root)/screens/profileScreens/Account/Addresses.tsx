import { AddressCard } from "@/components/account/AddressCard";
import { AddressSheet } from "@/components/account/AddressSheet";
import { SignInState } from "@/components/orders/SignInState";
import { BottomBar, Button, confirm, EmptyState, ErrorState, ScreenHeader, Skeleton } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useProfile, type Address } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useResponsive } from "@/styles/responsive";
import { goBackOr } from "@/utils/navigation";
import { problemText } from "@/utils/problemText";
import { router, useLocalSearchParams, type Href } from "expo-router";
import React, { useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, View } from "react-native";

const CHECKOUT = "/(root)/screens/Checkout" as Href;

export default function AddressesScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const profile = useProfile();
  const { addresses, isLoadingProfileData, profileDataError, refreshProfileData, setCheckoutAddressId } = profile;
  const { showSuccessToast, showErrorToast } = useToast();
  const { fromCheckout } = useLocalSearchParams<{ fromCheckout?: string }>();
  const choosing = fromCheckout === "1";
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pulling, setPulling] = useState(false);

  const choose = (id: string) => {
    setCheckoutAddressId(id);
    goBackOr(router, { fallback: CHECKOUT });
  };

  const run = async (id: string, work: () => Promise<void>, done: string, failed: string) => {
    setBusyId(id);
    try {
      await work();
      showSuccessToast(done);
    } catch (error) {
      showErrorToast(problemText(error, failed));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async (address: Address) => {
    const sure = await confirm({
      title: "Remove this address?",
      message: [address.label, address.street, address.city].filter(Boolean).join(", "),
      confirmLabel: "Remove",
      destructive: true,
    });
    if (sure) await run(address.id, () => profile.removeAddress(address.id), "Address removed", "We couldn’t remove that address.");
  };

  const saved = (id: string) => {
    showSuccessToast(editing === "new" ? "Address added" : "Address updated");
    setEditing(null);
    if (choosing) choose(id);
  };

  const refresh = () => {
    setPulling(true);
    void refreshProfileData().finally(() => setPulling(false));
  };

  const page = [styles.page, { backgroundColor: colors.background }];
  const title = choosing ? "Choose an address" : "Addresses";
  if (!user && !isHydrating) {
    return (
      <View style={page}>
        <ScreenHeader title={title} />
        <SignInState icon="map-pin" title="Log in to see your addresses" message="Save where you want things delivered, once." />
      </View>
    );
  }

  const add = () => setEditing("new");
  return (
    <View style={page}>
      <ScreenHeader title={title} />
      <ScrollView
        style={styles.page}
        contentContainerStyle={{ paddingTop: 8, paddingHorizontal: horizontalPadding, paddingBottom: 24 }}
        refreshControl={<RefreshControl refreshing={pulling} onRefresh={refresh} tintColor={colors.muted} colors={[colors.accent]} />}
      >
        <View style={styles.column}>
          {isHydrating || isLoadingProfileData ? (
            <View accessibilityLabel="Loading your addresses" style={styles.column}>
              <Skeleton height={190} />
              <Skeleton height={190} />
            </View>
          ) : addresses.length ? (
            addresses.map((address) => (
              <AddressCard
                key={address.id}
                address={address}
                busy={busyId === address.id}
                onUse={choosing ? () => choose(address.id) : undefined}
                onEdit={() => setEditing(address)}
                onMakeDefault={() =>
                  void run(
                    address.id,
                    () => profile.setDefaultAddress(address.id),
                    "Default address updated",
                    "We couldn’t update your default address.",
                  )
                }
                onRemove={() => void remove(address)}
              />
            ))
          ) : profileDataError ? (
            <ErrorState error={profileDataError} title="We couldn’t load your addresses" onRetry={refresh} retrying={pulling} />
          ) : (
            <EmptyState
              icon="map-pin"
              title="No addresses yet"
              message="Save where you want things delivered and checkout takes a few taps."
              action={{ label: "Add an address", onPress: add }}
            />
          )}
        </View>
      </ScrollView>
      {addresses.length ? (
        <BottomBar>
          <Button size="lg" icon="plus" label="Add a new address" onPress={add} style={styles.page} />
        </BottomBar>
      ) : null}
      <AddressSheet
        open={editing !== null}
        address={editing === "new" ? null : editing}
        onClose={() => setEditing(null)}
        onSaved={saved}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  column: { gap: 14, width: "100%", maxWidth: 640, alignSelf: "center" },
});
