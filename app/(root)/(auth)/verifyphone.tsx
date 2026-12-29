import AuthField from "@/components/auth/AuthField";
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
import { usePhoneVerification } from "@/hooks/usePhoneVerification";
import { exitAuthToHome, goToSignIn } from "@/utils/authNavigation";
import { formatGhanaPhoneDisplay, formatPhoneInput, validateGhanaPhone } from "@/utils/phone";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";

const RESEND_SECONDS = 45;
const emptyCode = () => Array.from({ length: OTP_LENGTH }, () => "");

/** Offered once the email is confirmed. Nothing on ODOS waits for it. */
export default function VerifyPhoneScreen() {
  const router = useRouter();
  const { user, isHydrating } = useAuth();
  const { showSuccessToast } = useToast();
  useBlockBackNavigation(true);

  const [phone, setPhone] = useState(() => formatPhoneInput(user?.phone_number ?? ""));
  const [phoneError, setPhoneError] = useState("");
  const [asking, setAsking] = useState<"number" | "code">("number");
  const [code, setCode] = useState(emptyCode);
  const input = useRef<TextInputInstance>(null);
  const { left, restart } = useCooldown(0);
  const { isVerified, verificationError, setVerificationError, isSendingCode, isVerifying, handleSendCode, handleVerify } =
    usePhoneVerification(phone, { linkToProfile: true });

  useEffect(() => {
    if (!isHydrating && !user) goToSignIn(router);
  }, [isHydrating, router, user]);

  const leave = () => exitAuthToHome(router, user);

  const send = async () => {
    if (isSendingCode) return;
    const problem = phone ? validateGhanaPhone(phone) ?? "" : "Enter your phone number.";
    setPhoneError(problem);
    if (problem) {
      input.current?.focus();
      return;
    }
    if (isVerified) {
      showSuccessToast("This number is already verified");
      leave();
      return;
    }
    const result = await handleSendCode();
    if (!result.success) return;
    setCode(emptyCode());
    restart(RESEND_SECONDS);
    setAsking("code");
  };

  const check = async (digits: string) => {
    if (isVerifying) return;
    if (digits.length !== OTP_LENGTH) {
      setVerificationError("Enter all six digits.");
      return;
    }
    const result = await handleVerify(digits);
    if (!result.success) {
      haptic.error();
      setCode(emptyCode());
      return;
    }
    haptic.success();
    showSuccessToast("Phone number verified");
    leave();
  };

  const skip = <AskLink label="Skip for now" onPress={leave} />;

  if (asking === "code") {
    return (
      <AuthScreenLayout
        place="home"
        title="Enter the code"
        subtitle={
          <Txt color="muted">
            We sent six digits by text to <Txt weight="semibold" tabular>{formatGhanaPhoneDisplay(phone)}</Txt>.
          </Txt>
        }
        onBack={() => {
          setVerificationError("");
          setAsking("number");
        }}
        action={<Button variant="accent" size="lg" full label="Verify number" onPress={() => void check(code.join(""))} loading={isVerifying} />}
        footer={skip}
      >
        <OtpCodeInput
          value={code}
          autoFocus
          source="sms"
          editable={!isVerifying}
          invalid={Boolean(verificationError)}
          onChange={(next) => {
            setCode(next);
            setVerificationError("");
          }}
          onComplete={(digits) => void check(digits)}
        />
        <Notice tone="danger" message={verificationError} style={styles.above} />
        <View style={styles.resend}>
          <ResendCode left={left} busy={isSendingCode} onPress={() => void send()} />
        </View>
      </AuthScreenLayout>
    );
  }

  return (
    <AuthScreenLayout
      place="home"
      title="Verify your phone"
      subtitle="This is optional. A verified number lets vendors and riders reach you about a delivery."
      action={
        <>
          <Notice tone="danger" message={verificationError} style={styles.below} />
          <Button variant="accent" size="lg" full label="Text me a code" onPress={() => void send()} loading={isSendingCode} />
        </>
      }
      footer={skip}
    >
      <AuthField
        ref={input}
        label="Phone number"
        placeholder="024 123 4567"
        value={formatTyping(phone)}
        onChangeText={(text) => {
          setPhone(formatPhoneInput(text.replace(/^\s*(\+|00)?\s*233\s*0?/, "0")));
          setPhoneError("");
          setVerificationError("");
        }}
        errorMessage={phoneError}
        helperText="You can also do this later from your profile."
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        returnKeyType="send"
        onSubmitEditing={() => void send()}
      />
    </AuthScreenLayout>
  );
}

/** 0241234567 as people read it out: 024 123 4567. */
function formatTyping(digits: string) {
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)].filter(Boolean).join(" ");
}

const styles = StyleSheet.create({
  above: { marginTop: 12 },
  below: { marginBottom: 10 },
  resend: { marginTop: 6 },
});
