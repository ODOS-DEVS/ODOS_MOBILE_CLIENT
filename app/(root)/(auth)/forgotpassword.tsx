import AuthField, { emailField, emailProblem } from "@/components/auth/AuthField";
import { AskLink } from "@/components/auth/AuthLinks";
import AuthScreenLayout from "@/components/auth/AuthScreenLayout";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { useAuth } from "@/context/AuthContext";
import { goToPasswordResetVerification, goToSignIn } from "@/utils/authNavigation";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { StyleSheet, type TextInputInstance } from "react-native";

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string | string[] }>();
  const { requestPasswordResetCode, isRequestingPasswordReset } = useAuth();
  const [email, setEmail] = useState(() => (Array.isArray(params.email) ? params.email[0] : params.email) ?? "");
  const [emailError, setEmailError] = useState("");
  const [generalError, setGeneralError] = useState("");
  const input = useRef<TextInputInstance>(null);

  // Usually opened on top of the login screen; going back keeps what was typed there.
  const back = () => (router.canGoBack() ? router.back() : goToSignIn(router));

  const send = async () => {
    if (isRequestingPasswordReset) return;
    const problem = emailProblem(email);
    setEmailError(problem);
    setGeneralError("");
    if (problem) {
      input.current?.focus();
      return;
    }
    const address = email.trim().toLowerCase();
    const result = await requestPasswordResetCode(address);
    if (!result.success) {
      setGeneralError(result.fieldErrors?.general || "We couldn’t send a reset code. Try again shortly.");
      return;
    }
    goToPasswordResetVerification(router, address);
  };

  return (
    <AuthScreenLayout
      place="door"
      title="Forgot your password?"
      subtitle="Enter the email on your ODOS account and we’ll send you a code to set a new one."
      onBack={back}
      action={
        <>
          <Notice tone="danger" message={generalError} style={styles.notice} />
          <Button variant="accent" size="lg" full label="Send reset code" onPress={() => void send()} loading={isRequestingPasswordReset} />
        </>
      }
      footer={<AskLink ask="Remembered it?" label="Log in" onPress={back} />}
    >
      <AuthField
        {...emailField}
        ref={input}
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setEmailError("");
          setGeneralError("");
        }}
        errorMessage={emailError}
        returnKeyType="send"
        onSubmitEditing={() => void send()}
      />
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({ notice: { marginBottom: 10 } });
