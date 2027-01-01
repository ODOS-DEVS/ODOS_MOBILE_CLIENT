import { BirthDateField } from "@/components/account/BirthDateField";
import { ProfilePhoto } from "@/components/account/ProfilePhoto";
import KeyboardAwareScrollView from "@/components/layout/KeyboardAwareScrollView";
import PhoneVerificationField from "@/components/profile/PhoneVerificationField";
import { BottomBar, Button, Chip, haptic, Notice, TextField, Txt } from "@/components/ui";
import { RegionCityFields } from "@/components/vendor/RegionCityFields";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { usePhoneVerification } from "@/hooks/usePhoneVerification";
import type { AuthFieldErrors, AuthUser, ProfileUpdatePayload } from "@/types/auth";
import { useResponsive } from "@/styles/responsive";
import { formatBirthDateForApi, parseBirthDateInput } from "@/utils/dateOfBirth";
import { buildFullName, parseFullName, validateNameParts } from "@/utils/fullName";
import { matchGhanaRegion } from "@/utils/ghanaLocations";
import { formatPhoneInput, validateGhanaPhone } from "@/utils/phone";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const GENDERS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "", label: "Prefer not to say" },
];

const draftOf = (user: AuthUser) => ({
  ...parseFullName(user.full_name),
  born: user.date_of_birth ?? "",
  gender: user.gender ?? "",
  region: matchGhanaRegion(user.region ?? "") ?? user.region ?? "",
  city: user.city ?? "",
});
type Draft = ReturnType<typeof draftOf>;

/** Only what was changed here, so nothing else on the account is touched. */
function changesOf(before: Draft, now: Draft): ProfileUpdatePayload {
  const change: ProfileUpdatePayload = {};
  const name = buildFullName(now);
  if (name !== buildFullName(before)) change.fullName = name;
  if (now.born !== before.born) change.dateOfBirth = now.born || null;
  if (now.gender !== before.gender) change.gender = now.gender || null;
  if (now.region !== before.region) change.region = now.region || null;
  if (now.city !== before.city) change.city = now.city || null;
  return change;
}

export function ProfileForm({ user }: { user: AuthUser }) {
  const { updateProfile, isUpdatingProfile } = useAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const insets = useSafeAreaInsets();
  const { horizontalPadding } = useResponsive();
  const [draft, setDraft] = useState(() => draftOf(user));
  const [errors, setErrors] = useState<AuthFieldErrors & { firstName?: string; lastName?: string }>({});
  const change = changesOf(draftOf(user), draft);
  const changed = Object.keys(change).length > 0;
  useUnsavedGuard(changed, "The changes to your details aren’t saved yet.");

  const set = (next: Partial<Draft>) => {
    setDraft((current) => ({ ...current, ...next }));
    setErrors({});
  };

  const save = async () => {
    const names = change.fullName === undefined ? null : validateNameParts(draft);
    if (names) {
      setErrors(names);
      haptic.error();
      showErrorToast(names.firstName ?? names.lastName ?? "");
      return;
    }
    setErrors({});
    const result = await updateProfile(change);
    if (result.success) {
      haptic.success();
      showSuccessToast("Profile updated");
      return;
    }
    haptic.error();
    const told = result.fieldErrors;
    setErrors({ ...told, firstName: told?.fullName, general: told?.general ?? told?.dateOfBirth ?? told?.gender });
    // The field may be scrolled out of sight.
    const reason = told && Object.values(told).find(Boolean);
    if (reason) showErrorToast(reason);
  };

  return (
    <>
      <KeyboardAwareScrollView style={styles.fill} contentContainerStyle={[styles.content, { paddingHorizontal: horizontalPadding, paddingBottom: insets.bottom + 40 }]}>
        <ProfilePhoto user={user} />
        <TextField
          label="First name"
          value={draft.firstName}
          onChangeText={(firstName) => set({ firstName })}
          autoCapitalize="words"
          autoComplete="given-name"
          textContentType="givenName"
          errorMessage={errors.firstName}
        />
        <TextField
          label="Last name"
          value={draft.lastName}
          onChangeText={(lastName) => set({ lastName })}
          autoCapitalize="words"
          autoComplete="family-name"
          textContentType="familyName"
          errorMessage={errors.lastName}
        />
        <TextField
          label="Other names"
          hint="Optional"
          value={draft.otherNames}
          onChangeText={(otherNames) => set({ otherNames })}
          autoCapitalize="words"
        />
        <TextField label="Email" value={user.email} editable={false} helperText={user.is_verified ? "Confirmed. Contact support to change it." : "Contact support to change it."} />
        <PhoneField user={user} />
        <BirthDateField value={parseBirthDateInput(draft.born)} onChange={(date) => set({ born: formatBirthDateForApi(date) ?? "" })} />
        <View style={styles.gender}>
          <Txt variant="label">Gender</Txt>
          <View style={styles.chips}>
            {GENDERS.map((option) => (
              <Chip
                key={option.label}
                label={option.label}
                selected={draft.gender === option.value}
                onPress={() => set({ gender: option.value })}
              />
            ))}
          </View>
        </View>
        <RegionCityFields region={draft.region} city={draft.city} onChange={set} errors={errors} />
        <Notice tone="danger" message={errors.general ?? ""} />
      </KeyboardAwareScrollView>
      {changed ? (
        <BottomBar>
          <Button size="lg" variant="accent" label="Save changes" loading={isUpdatingProfile} onPress={() => void save()} style={styles.fill} />
        </BottomBar>
      ) : null}
    </>
  );
}

/** A new number is saved when its code is right, so it has nothing to do with the button below. */
function PhoneField({ user }: { user: AuthUser }) {
  const { showSuccessToast } = useToast();
  const [phone, setPhone] = useState(user.phone_number ?? "");
  const [error, setError] = useState("");
  const verification = usePhoneVerification(phone, { linkToProfile: true });

  return (
    <PhoneVerificationField
      value={phone}
      onChangeText={(text) => {
        setPhone(formatPhoneInput(text));
        setError("");
      }}
      fieldError={error || (phone.length >= 10 ? (verification.phoneValidationError ?? undefined) : undefined)}
      verification={verification}
      onSendCode={async () => {
        const problem = validateGhanaPhone(phone);
        if (problem) {
          setError(problem);
          return false;
        }
        return (await verification.handleSendCode()).success;
      }}
      onVerify={async (code) => {
        const result = await verification.handleVerify(code);
        if (!result.success) return;
        haptic.success();
        showSuccessToast("Phone number saved");
      }}
    />
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { paddingTop: 4, width: "100%", maxWidth: 640, alignSelf: "center" },
  gender: { gap: 8, marginBottom: 16 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
