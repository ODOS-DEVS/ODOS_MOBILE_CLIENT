import { SignInState } from "@/components/orders/SignInState";
import { ScreenHeader, Skeleton, Txt } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useResponsive } from "@/styles/responsive";
import React from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A page of settings. `account` ones ask a guest to log in first. */
export function SettingsPage({ title, account = true, children }: { title: string; account?: boolean; children: React.ReactNode }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { user, isHydrating } = useAuth();
  const waiting = account && !user;
  return (
    <View style={[styles.page, { backgroundColor: colors.background }]}>
      <ScreenHeader title={waiting ? title : undefined} />
      {waiting && !isHydrating ? (
        <SignInState icon="user" title="Log in first" message="These settings belong to your account." />
      ) : (
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: 4, paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 40 }}>
          <View style={styles.column}>
            <Txt variant="title">{title}</Txt>
            {waiting ? <Skeleton height={240} /> : children}
          </View>
        </ScrollView>
      )}
    </View>
  );
}

export function SettingsSection({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <View style={styles.words}>
        <Txt variant="subheading" accessibilityRole="header">
          {title}
        </Txt>
        {description ? (
          <Txt variant="label" weight="regular" color="muted">
            {description}
          </Txt>
        ) : null}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  column: { gap: 28, width: "100%", maxWidth: 640, alignSelf: "center" },
  section: { gap: 12 },
  words: { gap: 4 },
});
