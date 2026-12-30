import { ProfileForm } from "@/components/account/ProfileForm";
import { SignInState } from "@/components/orders/SignInState";
import { ScreenHeader, Skeleton } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/styles/responsive";
import React from "react";
import { StyleSheet, View } from "react-native";

export default function ProfileScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader title={user ? undefined : "Your details"} />
      {!user && !isHydrating ? (
        <SignInState icon="user" title="Log in to see your profile" message="Your name, phone number and where you live are kept with your account." />
      ) : user ? (
        <ProfileForm key={user.id} user={user} />
      ) : (
        <View style={{ paddingHorizontal: horizontalPadding }}>
          <Skeleton height={320} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
});
