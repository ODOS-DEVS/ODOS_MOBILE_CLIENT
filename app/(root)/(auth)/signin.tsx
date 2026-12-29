import AuthDivider from "@/components/auth/AuthDivider";
import AuthField, { emailField, emailProblem } from "@/components/auth/AuthField";
import AuthGoogleSignInBlock from "@/components/auth/AuthGoogleSignInBlock";
import { AskLink } from "@/components/auth/AuthLinks";
import AuthScreenLayout from "@/components/auth/AuthScreenLayout";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { haptic } from "@/components/ui/haptics";
import { useAuth } from "@/context/AuthContext";
import { useAuthScreenRedirect } from "@/hooks/useAuthScreenRedirect";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { exitAuthToHome, goToEmailVerification, goToSignUp, openForgotPassword, openedFromApp } from "@/utils/authNavigation";
import { useRouter } from "expo-router";
import React, { useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";

export default function SignInScreen() {
  const router = useRouter();
  const { isSigningIn, signIn } = useAuth();
  useAuthScreenRedirect();
  useBlockBackNavigation(!openedFromApp());

  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [generalError, setGeneralError] = useState("");

  const handleSignIn = async () => {
    if (isSigningIn) return;
    const badEmail = emailProblem(email);
    const badPassword = password ? "" : "Enter your password.";
    setEmailError(badEmail);
    setPasswordError(badPassword);
    setGeneralError("");
    if (badEmail || badPassword) {
      (badEmail ? emailRef : passwordRef).current?.focus();
      return;
    }

    const address = email.trim().toLowerCase();
    const result = await signIn({ email, password });
    if (result.success) {
      if (result.requiresVerification) goToEmailVerification(router, address);
      return;
    }

    const general = result.fieldErrors?.general || result.message || "";
    if (result.code === "email_unverified") {
      // The password was right. The server has just emailed a fresh code.
      goToEmailVerification(router, address);
      return;
    }
    haptic.error();
    setEmailError(result.fieldErrors?.email || "");
    setPasswordError(result.fieldErrors?.password || "");
    setGeneralError(general);
  };

  return (
    <AuthScreenLayout
      place="shop"
      title="Welcome back"
      subtitle="Log in to track orders and check out faster."
      corner={
        <Button
          variant="outline"
          size="sm"
          label="Not now"
          accessibilityLabel="Not now, browse without logging in"
          onPress={() => exitAuthToHome(router)}
        />
      }
      action={
        <>
          <Notice tone="danger" message={generalError} style={styles.notice} />
          <Button variant="accent" size="lg" full label="Log in" onPress={() => void handleSignIn()} loading={isSigningIn} />
        </>
      }
      footer={<AskLink ask="New to ODOS?" label="Create an account" onPress={() => goToSignUp(router)} />}
    >
      <AuthGoogleSignInBlock variant="signin" disabled={isSigningIn} />
      <AuthDivider />
      <AuthField
        {...emailField}
        ref={emailRef}
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setEmailError("");
          setGeneralError("");
        }}
        errorMessage={emailError}
        returnKeyType="next"
        // Keeps the keyboard up while the focus moves on. Otherwise it drops and springs back.
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
        containerStyle={styles.field}
      />
      <AuthField
        ref={passwordRef}
        label="Password"
        secureTextEntry
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          setPasswordError("");
          setGeneralError("");
        }}
        errorMessage={passwordError}
        autoCapitalize="none"
        autoCorrect={false}
        textContentType="password"
        autoComplete="current-password"
        returnKeyType="go"
        onSubmitEditing={() => void handleSignIn()}
        containerStyle={styles.last}
      />
      <View style={styles.forgot}>
        <AskLink label="Forgot password?" onPress={() => openForgotPassword(router, email.trim() || undefined)} />
      </View>
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  notice: { marginBottom: 10 },
  field: { marginBottom: 14 },
  last: { marginBottom: 0 },
  forgot: { alignSelf: "flex-start", marginLeft: -8 },
});
