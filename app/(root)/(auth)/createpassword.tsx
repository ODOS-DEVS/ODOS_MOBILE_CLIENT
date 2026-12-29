import AuthField from "@/components/auth/AuthField";
import { AskLink } from "@/components/auth/AuthLinks";
import AuthScreenLayout from "@/components/auth/AuthScreenLayout";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PASSWORD_HELPER_TEXT, passwordRejectionReason } from "@/constants/password";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { openForgotPassword, resetAuthStackToSignIn } from "@/utils/authNavigation";
import { clearPasswordResetSession, getPasswordResetToken, loadPasswordResetToken } from "@/utils/passwordResetSession";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, type TextInputInstance } from "react-native";

export default function CreatePasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string | string[] }>();
  const email = Array.isArray(params.email) ? params.email[0] : params.email;
  const { resetPassword, isResettingPassword } = useAuth();
  const { showSuccessToast } = useToast();

  const [token, setToken] = useState<string | null>(() => getPasswordResetToken(email));
  const [state, setState] = useState<"looking" | "ready" | "expired">(token && email ? "ready" : "looking");
  const [changed, setChanged] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmError, setConfirmError] = useState("");
  const [generalError, setGeneralError] = useState("");
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  // Going back to the login screen underneath counts as a step back, so the
  // block has to be lifted first.
  useBlockBackNavigation(!changed);
  useEffect(() => {
    if (changed) resetAuthStackToSignIn(router);
  }, [changed, router]);

  // Closing the app halfway leaves the reset saved on the phone for a few minutes.
  useEffect(() => {
    let gone = false;
    void loadPasswordResetToken(email).then((saved) => {
      if (gone) return;
      setToken(saved ?? null);
      setState(email && saved ? "ready" : "expired");
    });
    return () => {
      gone = true;
    };
  }, [email]);

  const startAgain = () => {
    clearPasswordResetSession();
    openForgotPassword(router, email, { replace: true });
  };

  const save = async () => {
    if (isResettingPassword) return;
    const badPassword = passwordRejectionReason(password) ?? "";
    const badConfirm = !confirm ? "Type the password again." : confirm !== password ? "The passwords don’t match." : "";
    setPasswordError(badPassword);
    setConfirmError(badConfirm);
    setGeneralError("");
    if (badPassword || badConfirm) {
      (badPassword ? passwordRef : confirmRef).current?.focus();
      return;
    }
    if (!email || !token) {
      setState("expired");
      return;
    }

    const result = await resetPassword(email, token, password);
    if (!result.success) {
      const about = result.fieldErrors?.password || "";
      setPasswordError(about);
      setGeneralError(about ? "" : result.fieldErrors?.general || "We couldn’t change your password. Try again shortly.");
      return;
    }
    clearPasswordResetSession();
    showSuccessToast("Password changed. Log in with the new one.");
    setChanged(true);
  };

  if (state === "expired") {
    return (
      <AuthScreenLayout
        place="door"
        title="This reset has run out"
        subtitle="Codes only last a few minutes. Send yourself a new one to carry on."
        onBack={startAgain}
        action={<Button variant="accent" size="lg" full label="Send a new code" onPress={startAgain} />}
      />
    );
  }

  return (
    <AuthScreenLayout
      place="door"
      title="Set a new password"
      subtitle="Code accepted. Choose a password you haven’t used on ODOS before."
      onBack={startAgain}
      action={
        <>
          <Notice tone="danger" message={generalError} style={styles.notice} />
          <Button
            variant="accent"
            size="lg"
            full
            label="Change password"
            onPress={() => void save()}
            loading={isResettingPassword || state === "looking"}
          />
        </>
      }
      footer={generalError ? <AskLink label="Start the reset again" onPress={startAgain} /> : null}
    >
      <AuthField
        ref={passwordRef}
        label="New password"
        secureTextEntry
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setPasswordError(passwordError ? passwordRejectionReason(text) ?? "" : "");
          setGeneralError("");
        }}
        onBlur={() => password && setPasswordError(passwordRejectionReason(password) ?? "")}
        errorMessage={passwordError}
        helperText={PASSWORD_HELPER_TEXT}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => confirmRef.current?.focus()}
      />
      <AuthField
        ref={confirmRef}
        label="Confirm new password"
        secureTextEntry
        value={confirm}
        onChangeText={(text) => {
          setConfirm(text);
          setConfirmError("");
          setGeneralError("");
        }}
        errorMessage={confirmError}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="newPassword"
        autoComplete="new-password"
        returnKeyType="go"
        onSubmitEditing={() => void save()}
      />
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({ notice: { marginBottom: 10 } });
