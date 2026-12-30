import AuthConsentCheckbox from "@/components/auth/AuthConsentCheckbox";
import AuthDivider from "@/components/auth/AuthDivider";
import AuthField, { emailField, emailProblem } from "@/components/auth/AuthField";
import AuthGoogleSignInBlock from "@/components/auth/AuthGoogleSignInBlock";
import { AskLink } from "@/components/auth/AuthLinks";
import AuthScreenLayout from "@/components/auth/AuthScreenLayout";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { haptic } from "@/components/ui/haptics";
import { PASSWORD_HELPER_TEXT, passwordRejectionReason } from "@/constants/password";
import { useAuth } from "@/context/AuthContext";
import { useAuthScreenRedirect } from "@/hooks/useAuthScreenRedirect";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { exitAuthToHome, goToEmailVerification, goToSignIn, openedFromApp } from "@/utils/authNavigation";
import { buildFullName, validateNameParts } from "@/utils/fullName";
import { useFocusEffect, useRouter } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import { BackHandler, StyleSheet, View, useWindowDimensions, type TextInputInstance } from "react-native";

type Errors = Partial<Record<"firstName" | "lastName" | "email" | "password" | "confirm" | "consent" | "general", string>>;

/** Asked first: who they are. The password has a screen to itself. */
const WHO = ["firstName", "lastName", "email", "consent"] as const;

const CONSENT = "Please accept the Terms and Privacy Policy to continue.";

/** Two short steps: who you are, then a password. */
export default function SignUpScreen() {
  const router = useRouter();
  const { fontScale } = useWindowDimensions();
  const { isSigningUp, signUp } = useAuth();
  useAuthScreenRedirect();

  const [step, setStep] = useState<"who" | "password">("who");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [consented, setConsented] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const firstNameRef = useRef<TextInputInstance>(null);
  const lastNameRef = useRef<TextInputInstance>(null);
  const emailRef = useRef<TextInputInstance>(null);
  const passwordRef = useRef<TextInputInstance>(null);
  const confirmRef = useRef<TextInputInstance>(null);

  const say = (next: Errors) => setErrors((now) => ({ ...now, ...next }));
  const edit = (set: (text: string) => void, field: keyof Errors) => (text: string) => {
    set(text);
    say({ [field]: "", general: "" });
  };

  // A swipe back from the password would lose what was typed before it.
  useBlockBackNavigation(step === "password" || !openedFromApp());

  const toWho = useCallback(() => {
    setErrors({});
    setStep("who");
  }, []);

  // Android's own back goes to the step before, as the arrow does.
  useFocusEffect(
    useCallback(() => {
      if (step === "who") return;
      const back = BackHandler.addEventListener("hardwareBackPress", () => {
        toWho();
        return true;
      });
      return () => back.remove();
    }, [step, toWho]),
  );

  const next = () => {
    const names = validateNameParts({ firstName, lastName });
    const found: Errors = {
      firstName: names?.firstName,
      lastName: names?.lastName,
      email: emailProblem(email),
      consent: consented ? "" : CONSENT,
    };
    // The box may be scrolled out of sight, so it is also said by the button.
    const first = WHO.find((field) => found[field]);
    setErrors({ ...found, general: first === "consent" ? CONSENT : "" });
    if (!first) {
      setStep("password");
      return;
    }
    haptic.error();
    const field = { firstName: firstNameRef, lastName: lastNameRef, email: emailRef, consent: null }[first];
    field?.current?.focus();
  };

  const handleSignUp = async () => {
    if (isSigningUp) return;
    const found: Errors = {
      password: passwordRejectionReason(password) ?? "",
      confirm: !confirm ? "Type the password again." : confirm !== password ? "The passwords don’t match." : "",
    };
    setErrors(found);
    if (found.password || found.confirm) {
      haptic.error();
      (found.password ? passwordRef : confirmRef).current?.focus();
      return;
    }

    const address = email.trim().toLowerCase();
    const result = await signUp({ fullName: buildFullName({ firstName, lastName, otherNames: "" }), email, password });
    if (result.success) {
      // The account is made. Logging in waits for the code that was just emailed.
      goToEmailVerification(router, address);
      return;
    }

    const general = result.fieldErrors?.general || result.message || "";
    haptic.error();
    setErrors({
      firstName: result.fieldErrors?.fullName,
      email: result.fieldErrors?.email,
      password: result.fieldErrors?.password,
      general,
    });
    // What was refused is on the step before.
    if (result.fieldErrors?.email || result.fieldErrors?.fullName) setStep("who");
  };

  // Two names share a line until the text is large enough to need its own.
  const together = fontScale < 1.3;

  if (step === "password") {
    return (
      <AuthScreenLayout
        key="password"
        place="bargain"
        title="Pick a password"
        subtitle="Last step. Make it one only you know."
        onBack={toWho}
        action={
          <>
            <Notice tone="danger" message={errors.general ?? ""} style={styles.notice} />
            <Button variant="accent" size="lg" full label="Create account" onPress={() => void handleSignUp()} loading={isSigningUp} />
          </>
        }
      >
        {/* Beside the password, so the phone saves the two together. */}
        <AuthField {...emailField} value={email.trim().toLowerCase()} editable={false} containerStyle={styles.field} />
        <AuthField
          ref={passwordRef}
          autoFocus
          label="Password"
          secureTextEntry
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            // Once it has been refused, say so until it is fixed and not only on the next try.
            say({ password: errors.password ? passwordRejectionReason(text) ?? "" : "", general: "" });
          }}
          onBlur={() => password && say({ password: passwordRejectionReason(password) ?? "" })}
          errorMessage={errors.password}
          helperText={PASSWORD_HELPER_TEXT}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
          autoComplete="new-password"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => confirmRef.current?.focus()}
          containerStyle={styles.field}
        />
        <AuthField
          ref={confirmRef}
          label="Confirm password"
          secureTextEntry
          value={confirm}
          onChangeText={edit(setConfirm, "confirm")}
          onBlur={() => confirm && say({ confirm: confirm === password ? "" : "The passwords don’t match." })}
          errorMessage={errors.confirm}
          autoCapitalize="none"
          autoCorrect={false}
          textContentType="newPassword"
          autoComplete="new-password"
          returnKeyType="go"
          onSubmitEditing={() => void handleSignUp()}
          containerStyle={styles.last}
        />
      </AuthScreenLayout>
    );
  }

  return (
    <AuthScreenLayout
      place="bargain"
      title="Create your account"
      subtitle="Two short steps and you can shop."
      corner={
        <Button
          variant="outline"
          size="sm"
          label="Not now"
          accessibilityLabel="Not now, browse without an account"
          onPress={() => exitAuthToHome(router)}
        />
      }
      action={
        <>
          <Notice tone="danger" message={errors.general ?? ""} style={styles.notice} />
          <Button variant="accent" size="lg" full label="Continue" onPress={next} />
        </>
      }
      footer={<AskLink ask="Already have an account?" label="Log in" onPress={() => goToSignIn(router)} />}
    >
      <AuthGoogleSignInBlock
        variant="signup"
        disabled={isSigningUp}
        beforeSignIn={() => {
          if (consented) return true;
          say({ consent: CONSENT, general: CONSENT });
          return false;
        }}
      />
      <AuthDivider />
      <View style={together ? styles.names : null}>
        <AuthField
          ref={firstNameRef}
          label="First name"
          value={firstName}
          onChangeText={edit(setFirstName, "firstName")}
          errorMessage={errors.firstName}
          autoCapitalize="words"
          autoCorrect={false}
          textContentType="givenName"
          autoComplete="given-name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => lastNameRef.current?.focus()}
          containerStyle={together ? styles.half : styles.field}
        />
        <AuthField
          ref={lastNameRef}
          label="Last name"
          value={lastName}
          onChangeText={edit(setLastName, "lastName")}
          errorMessage={errors.lastName}
          autoCapitalize="words"
          autoCorrect={false}
          textContentType="familyName"
          autoComplete="family-name"
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => emailRef.current?.focus()}
          containerStyle={together ? styles.half : styles.field}
        />
      </View>
      <AuthField
        {...emailField}
        ref={emailRef}
        value={email}
        onChangeText={edit(setEmail, "email")}
        onBlur={() => email.trim() && say({ email: emailProblem(email) })}
        errorMessage={errors.email}
        returnKeyType="done"
        containerStyle={styles.field}
      />
      <AuthConsentCheckbox
        checked={consented}
        onToggle={(next) => {
          setConsented(next);
          say(errors.general === CONSENT ? { consent: "", general: "" } : { consent: "" });
        }}
        error={errors.consent}
      />
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  notice: { marginBottom: 10 },
  names: { flexDirection: "row", gap: 12, marginBottom: 14 },
  half: { flex: 1, marginBottom: 0 },
  field: { marginBottom: 14 },
  last: { marginBottom: 6 },
});
