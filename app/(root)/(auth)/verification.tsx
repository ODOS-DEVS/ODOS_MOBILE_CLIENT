import { AskLink, ResendCode } from "@/components/auth/AuthLinks";
import AuthScreenLayout from "@/components/auth/AuthScreenLayout";
import OtpCodeInput, { OTP_LENGTH } from "@/components/auth/OtpCodeInput";
import { useCooldown } from "@/components/auth/useCooldown";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { Txt } from "@/components/ui/Txt";
import { haptic } from "@/components/ui/haptics";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { exitAuthToHome, goToCreatePassword, goToSignIn, goToSignUp, openForgotPassword } from "@/utils/authNavigation";
import { useLocalSearchParams, useRouter, type Href } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";

// The server refuses another code sooner than this (OTP_RESEND_COOLDOWN_SECONDS).
const RESEND_SECONDS = 45;

const emptyCode = () => Array.from({ length: OTP_LENGTH }, () => "");
const only = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value);

export default function VerificationScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string | string[]; mode?: string | string[] }>();
  const { showSuccessToast } = useToast();
  const {
    user,
    confirmEmail,
    resendEmailCode,
    signOut,
    verifyEmail,
    resendVerificationCode,
    requestPasswordResetCode,
    verifyPasswordResetCode,
  } = useAuth();
  useBlockBackNavigation(true);

  const resetting = only(params.mode) === "password-reset";
  const signingUp = only(params.mode) === "sign-up";
  const email = only(params.email) || user?.email || "";

  const [code, setCode] = useState(emptyCode);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  // Set before the account turns verified, so the redirect below lets the good news show.
  const finishing = useRef(false);
  const { left, restart } = useCooldown(RESEND_SECONDS);

  useEffect(() => {
    if (!resetting && user?.is_verified && !finishing.current) exitAuthToHome(router, user);
  }, [resetting, router, user]);

  useEffect(() => {
    if (email) return;
    if (resetting) openForgotPassword(router, undefined, { replace: true });
    else goToSignIn(router);
  }, [email, resetting, router]);

  const refuse = (message: string) => {
    haptic.error();
    setCode(emptyCode());
    setError(message);
  };

  const checkResetCode = async (digits: string) => {
    const result = await verifyPasswordResetCode(email, digits);
    if (result.success && result.resetToken) {
      goToCreatePassword(router, email, result.resetToken);
      return;
    }
    refuse(result.fieldErrors?.general || "That code didn’t work. Check it, or send a new one.");
  };

  const checkEmailCode = async (digits: string) => {
    finishing.current = true;
    // Before there is a session the code itself logs them in.
    const result = await (user ? verifyEmail(digits) : confirmEmail(email, digits));
    if (result.success) {
      setDone(true);
      return;
    }
    finishing.current = false;
    refuse(result.fieldErrors?.general || "That code didn’t work. Check it, or send a new one.");
  };

  const check = async (digits: string) => {
    if (checking) return;
    if (digits.length !== OTP_LENGTH) {
      setError("Enter all six digits.");
      return;
    }
    setError("");
    setChecking(true);
    try {
      await (resetting ? checkResetCode(digits) : checkEmailCode(digits));
    } finally {
      setChecking(false);
    }
  };

  const resend = async () => {
    if (left > 0 || sending) return;
    setError("");
    setSending(true);
    let problem = "";
    const result = resetting
      ? await requestPasswordResetCode(email)
      : await (user ? resendVerificationCode() : resendEmailCode(email));
    if (!result.success) problem = result.fieldErrors?.general || "We couldn’t send a new code. Try again shortly.";
    setSending(false);
    if (problem) {
      setError(problem);
      return;
    }
    setCode(emptyCode());
    restart();
    showSuccessToast("A new code is on its way");
  };

  const changeEmail = () => {
    if (resetting) {
      openForgotPassword(router, email, { replace: true });
      return;
    }
    void (async () => {
      if (user) await signOut();
      if (signingUp) goToSignUp(router);
      else goToSignIn(router);
    })();
  };

  if (done) {
    return (
      <AuthScreenLayout
        key="done"
        title="Your account is ready"
        subtitle="Your email is confirmed and you’re logged in."
        action={<Button variant="accent" size="lg" full label="Start shopping" onPress={() => exitAuthToHome(router, user)} />}
        footer={
          <AskLink label="Verify your phone number" onPress={() => router.replace("/(root)/(auth)/verifyphone" as Href)} />
        }
      >
        <Txt color="muted">
          Verifying your phone number is optional. It lets shops and riders reach you about a delivery.
        </Txt>
      </AuthScreenLayout>
    );
  }

  return (
    <AuthScreenLayout
      title="Check your email"
      subtitle={
        <Txt color="muted">
          {resetting ? "If " : "Enter the six-digit code we sent to "}
          <Txt weight="semibold">{email}</Txt>
          {resetting ? " has an ODOS account, we’ve sent it a six-digit code." : "."}
        </Txt>
      }
      onBack={changeEmail}
      action={
        <Button
          variant="accent"
          size="lg"
          full
          label={resetting ? "Continue" : "Verify and continue"}
          onPress={() => void check(code.join(""))}
          loading={checking}
        />
      }
      footer={<AskLink ask="Wrong email?" label={signingUp ? "Start again" : "Go back"} onPress={changeEmail} />}
    >
      <OtpCodeInput
        value={code}
        autoFocus
        source="email"
        editable={!checking}
        invalid={Boolean(error)}
        onChange={(next) => {
          setCode(next);
          setError("");
        }}
        onComplete={(digits) => void check(digits)}
      />
      <Notice tone="danger" message={error} style={styles.notice} />
      <View style={styles.resend}>
        <ResendCode left={left} busy={sending} onPress={() => void resend()} />
        <Txt variant="small" color="muted">It can take a minute. Look in your spam folder too.</Txt>
      </View>
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  notice: { marginTop: 12 },
  resend: { marginTop: 6 },
});
