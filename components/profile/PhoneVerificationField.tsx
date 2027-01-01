import OtpCodeInput, { OTP_LENGTH } from "@/components/auth/OtpCodeInput";
import { useCooldown } from "@/components/auth/useCooldown";
import { Button, Icon, TextField, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { usePhoneVerification } from "@/hooks/usePhoneVerification";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

type PhoneVerificationState = ReturnType<typeof usePhoneVerification>;

const noDigits = () => Array.from({ length: OTP_LENGTH }, () => "");

/** A phone number, and the text message that proves it is theirs. */
export default function PhoneVerificationField({
  label = "Phone number",
  placeholder = "0541234567",
  value,
  onChangeText,
  fieldError,
  verification,
  onSendCode,
  onVerify,
  verifiedTitle = "Verified",
}: {
  label?: string;
  placeholder?: string;
  value: string;
  onChangeText: (value: string) => void;
  fieldError?: string;
  verification: PhoneVerificationState;
  /** Whether a code went out. The wait before another starts only then. */
  onSendCode: () => Promise<boolean>;
  onVerify: (code: string) => void | Promise<void>;
  verifiedTitle?: string;
}) {
  const { colors } = useTheme();
  const proved = Boolean(verification.isVerified && verification.normalizedPhone);
  return (
    <View>
      <TextField
        label={label}
        icon="phone"
        placeholder={placeholder}
        value={value}
        keyboardType="phone-pad"
        textContentType="telephoneNumber"
        autoComplete="tel"
        maxLength={24}
        onChangeText={(next) => {
          onChangeText(next);
          verification.setVerificationError("");
        }}
        // What was asked for has been done, whatever the form last said.
        errorMessage={proved ? undefined : fieldError}
        hint={
          proved ? (
            <View style={styles.proved}>
              <Icon name="circle-check" size={16} color={colors.success} />
              <Txt variant="small" color="success">
                {verifiedTitle}
              </Txt>
            </View>
          ) : undefined
        }
      />
      {verification.showVerificationPanel && verification.normalizedPhone ? (
        // A new number starts again, with empty boxes.
        <CodeStep key={verification.normalizedPhone} verification={verification} onSendCode={onSendCode} onVerify={onVerify} />
      ) : null}
    </View>
  );
}

function CodeStep({
  verification,
  onSendCode,
  onVerify,
}: {
  verification: PhoneVerificationState;
  /** Whether a code went out. The wait before another starts only then. */
  onSendCode: () => Promise<boolean>;
  onVerify: (code: string) => void | Promise<void>;
}) {
  const { codeSent, isSendingCode, isVerifying, verificationError, setVerificationError } = verification;
  const [code, setCode] = useState(noDigits);
  const { left, restart } = useCooldown(0);

  const send = async () => {
    setCode(noDigits());
    if (await onSendCode()) restart(45);
  };

  const check = async (digits: string) => {
    await onVerify(digits);
    // A right code takes this step away. A wrong one leaves empty boxes to try again in.
    setCode(noDigits());
  };

  return (
    <View style={styles.step}>
      {codeSent ? (
        <>
          <Txt variant="label">Enter the code we sent by text message</Txt>
          <OtpCodeInput
            value={code}
            onChange={(next) => {
              setCode(next);
              setVerificationError("");
            }}
            onComplete={(digits) => void check(digits)}
            compact
            autoFocus
            source="sms"
            editable={!isVerifying}
            invalid={Boolean(verificationError)}
          />
        </>
      ) : (
        <Txt variant="small" color="muted">
          We’ll text you a code to check it is your number.
        </Txt>
      )}
      {verificationError ? (
        <Txt variant="small" color="danger" accessibilityLiveRegion="polite">
          {verificationError}
        </Txt>
      ) : null}
      <Button
        size="sm"
        variant="outline"
        style={styles.button}
        label={!codeSent ? "Text me a code" : left ? `Send again in ${left}s` : "Send again"}
        disabled={codeSent && left > 0}
        loading={isSendingCode || isVerifying}
        onPress={() => void send()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  proved: { flexDirection: "row", alignItems: "center", gap: 4 },
  step: { gap: 10, marginBottom: 20 },
  button: { alignSelf: "flex-start" },
});
