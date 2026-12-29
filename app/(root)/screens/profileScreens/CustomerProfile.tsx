import { ProfileForm } from "@/components/account/ProfileForm";
import KeyboardAwareScrollView from "@/components/layout/KeyboardAwareScrollView";
import { SignInState } from "@/components/orders/SignInState";
import { ScreenHeader, Skeleton } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/styles/responsive";
import React from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function ProfileScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader title="Profile" />
      {!user && !isHydrating ? (
        <SignInState icon="user" title="Log in to see your profile" message="Your name, phone number and where you live are kept with your account." />
      ) : (
        <KeyboardAwareScrollView contentContainerStyle={{ paddingTop: 8, paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 40 }}>
          <View style={styles.column}>{user ? <ProfileForm key={user.id} user={user} /> : <Skeleton height={320} />}</View>
        </KeyboardAwareScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  column: { width: "100%", maxWidth: 640, alignSelf: "center" },
});
