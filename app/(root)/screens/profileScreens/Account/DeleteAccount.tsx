import KeyboardAwareScrollView from "@/components/layout/KeyboardAwareScrollView";
import { SignInState } from "@/components/orders/SignInState";
import { Button, confirm, haptic, Icon, Notice, Press, Rule, ScreenHeader, Skeleton, TextField, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { authApi, type DeletionCheck } from "@/services/authApi";
import { useResponsive } from "@/styles/responsive";
import { problemText } from "@/utils/problemText";
import { router, usePreventRemove, type Href } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const RULES = [
  { title: "It’s for good", body: "ODOS can’t bring the account back. To shop with one again you’d start a new one." },
  {
    title: "It closes your whole ODOS account",
    body: "The website and the rider app use the same one. A shop you run closes with it.",
  },
  {
    title: "What is deleted",
    body: "Your name, email, phone number, photo and birthday, your saved addresses and payment methods, your cart, wishlist and browsing history.",
  },
  {
    title: "What is kept, without your name",
    body: "Orders, payments and wallet records, because sellers and tax rules need them. Reviews you wrote stay up.",
  },
  { title: "What must be settled first", body: "Orders on their way, open returns and money still in your wallet." },
];

/** For people who log in with Google or Apple, who have no password to give. */
const WORD = "DELETE";

export default function DeleteAccountScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const { user, accessToken, isHydrating, isSigningOut: deleting, deleteAccount } = useAuth();
  const { showSuccessToast } = useToast();
  const [check, setCheck] = useState<DeletionCheck | null>(null);
  const [checking, setChecking] = useState(true);
  const [understood, setUnderstood] = useState(false);
  const [proof, setProof] = useState("");
  const [problem, setProblem] = useState("");
  usePreventRemove(deleting, () => undefined);

  const load = useCallback(async () => {
    if (!accessToken) return;
    setChecking(true);
    try {
      setCheck(await authApi.deletionCheck(accessToken));
      setProblem("");
    } catch (error) {
      setProblem(problemText(error, "We couldn’t check your account. Check your connection and try again."));
    } finally {
      setChecking(false);
    }
  }, [accessToken]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- marks the check as running before asking
    void load();
  }, [load]);

  const byPassword = Boolean(check?.requires_password);
  const blocked = check !== null && !check.can_delete;
  const ready = understood && (byPassword ? proof.length > 0 : proof.trim().toUpperCase() === WORD);

  const remove = async () => {
    const sure = await confirm({
      title: "Delete your account?",
      message: "This can’t be undone.",
      confirmLabel: "Delete account",
      cancelLabel: "Keep my account",
      destructive: true,
    });
    if (!sure) return;
    setProblem("");
    const result = await deleteAccount(byPassword ? proof : null);
    if (result.success) {
      haptic.success();
      showSuccessToast("Your account has been deleted");
      router.replace("/(root)/(tabs)" as Href);
      return;
    }
    haptic.error();
    await load();
    setProblem(result.fieldErrors?.general ?? "We couldn’t delete your account. Try again.");
  };

  const page = [styles.page, { backgroundColor: colors.background }];
  // Still on the way out, once the account is gone.
  if (!user && !deleting && !isHydrating) {
    return (
      <View style={page}>
        <ScreenHeader title="Delete account" />
        <SignInState icon="user" title="Log in first" message="You can only delete the account you are logged in to." />
      </View>
    );
  }

  return (
    <View style={page}>
      <ScreenHeader title="Delete account" subtitle={user?.email} />
      <KeyboardAwareScrollView contentContainerStyle={{ paddingTop: 8, paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 40 }}>
        <View style={styles.column}>
          {blocked ? <Notice tone="warning" title="You can’t delete it yet" message={check.blockers.join("\n\n")} /> : null}
          <View>
            <Txt variant="heading" accessibilityRole="header" style={styles.heading}>
              Before you delete it
            </Txt>
            {RULES.map((rule) => (
              <View key={rule.title}>
                <Rule />
                <View style={styles.rule}>
                  <Txt weight="semibold">{rule.title}</Txt>
                  <Txt variant="label" weight="regular" color="muted">
                    {rule.body}
                  </Txt>
                </View>
              </View>
            ))}
            <Rule />
          </View>

          {!check && checking ? <Skeleton height={120} /> : null}
          {check && !blocked ? (
            <View>
              <Tick
                label="I understand that my account is deleted for good."
                checked={understood}
                disabled={deleting}
                onChange={setUnderstood}
              />
              <TextField
                label={byPassword ? "Your password" : `Type ${WORD} to confirm`}
                icon={byPassword ? "lock" : undefined}
                placeholder={byPassword ? "Your ODOS password" : WORD}
                value={proof}
                onChangeText={(text) => {
                  setProof(text);
                  setProblem("");
                }}
                secureTextEntry={byPassword}
                autoCapitalize={byPassword ? "none" : "characters"}
                autoCorrect={false}
                autoComplete={byPassword ? "current-password" : "off"}
                textContentType={byPassword ? "password" : "none"}
                editable={!deleting}
                returnKeyType="done"
                containerStyle={styles.proof}
              />
            </View>
          ) : null}
          <Notice tone="danger" message={problem} />
          {check && !blocked ? (
            <Button size="lg" full variant="danger" label="Delete my account" disabled={!ready} loading={deleting} onPress={() => void remove()} />
          ) : (
            <Button
              size="lg"
              full
              variant="outline"
              label={blocked ? "Check again" : "Try again"}
              loading={checking}
              onPress={() => void load()}
            />
          )}
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

function Tick({ label, checked, disabled, onChange }: { label: string; checked: boolean; disabled: boolean; onChange: (next: boolean) => void }) {
  const { colors } = useTheme();
  return (
    <Press
      onPress={() => {
        haptic.tap();
        onChange(!checked);
      }}
      disabled={disabled}
      sink={0.99}
      accessibilityRole="checkbox"
      accessibilityLabel={label}
      accessibilityState={{ checked, disabled }}
      style={styles.tick}
    >
      <View
        style={[
          styles.box,
          { borderColor: checked ? colors.foreground : colors.muted, backgroundColor: checked ? colors.foreground : colors.surface },
        ]}
      >
        {checked ? <Icon name="check" size={16} strokeWidth={3} color={colors.background} /> : null}
      </View>
      <Txt style={styles.page}>{label}</Txt>
    </Press>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1 },
  column: { gap: 20, width: "100%", maxWidth: 640, alignSelf: "center" },
  heading: { paddingBottom: 12 },
  rule: { gap: 3, paddingVertical: 14 },
  tick: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 48 },
  box: { width: 24, height: 24, borderRadius: radius.sm ?? 6, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  proof: { marginTop: 14, marginBottom: 0 },
});
