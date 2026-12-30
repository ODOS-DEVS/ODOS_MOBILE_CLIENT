import { AddressPin, type Pin } from "@/components/account/AddressPin";
import { Button, Chip, haptic, Notice, Press, Sheet, TextField, ToggleRow, Txt } from "@/components/ui";
import PhoneVerificationField from "@/components/profile/PhoneVerificationField";
import { RegionCityFields } from "@/components/vendor/RegionCityFields";
import { useAuth } from "@/context/AuthContext";
import { useProfile, type Address } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import { usePhoneVerification } from "@/hooks/usePhoneVerification";
import { useVisit } from "@/hooks/useVisit";
import { addressProblems, type AddressDraft, type AddressErrors } from "@/utils/addressForm";
import { matchGhanaRegion } from "@/utils/ghanaLocations";
import { normalizeGhanaGpsCode } from "@/utils/ghanaGpsCode";
import { formatPhoneInput } from "@/utils/phone";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** Three short steps, and the fields that can be wrong in each. */
const STEPS: { name: string; fields: (keyof AddressDraft)[] }[] = [
  { name: "Where", fields: ["region", "city", "street"] },
  { name: "Who", fields: ["fullName", "phone"] },
  { name: "Extras", fields: ["label", "area", "houseNumber", "landmark", "gpsCode", "deliveryInstructions"] },
];
const LABELS = ["Home", "Work", "Family"];

const text = (value?: string | null) => value?.trim() || null;

/** Adds an address, or changes one. */
export function AddressSheet({
  open,
  address,
  onClose,
  onSaved,
}: {
  open: boolean;
  address: Address | null;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  // Started afresh each time, so nothing typed for one address turns up in another.
  const visit = useVisit(open);
  if (!visit) return null;
  return <AddressForm key={visit} open={open} address={address} onClose={onClose} onSaved={onSaved} />;
}

function AddressForm({ open, address, onClose, onSaved }: { open: boolean; address: Address | null; onClose: () => void; onSaved: (id: string) => void }) {
  const { user } = useAuth();
  const { addresses, addAddress, updateAddress } = useProfile();
  const [draft, setDraft] = useState<AddressDraft>(() => ({
    label: address?.label ?? (addresses.length ? "" : "Home"),
    fullName: address?.fullName ?? user?.full_name ?? "",
    phone: address?.phone ?? user?.phone_number ?? "",
    street: address?.street ?? "",
    region: matchGhanaRegion(address?.region ?? user?.region ?? "") ?? "",
    city: address?.city ?? user?.city ?? "",
    area: address?.area ?? "",
    houseNumber: address?.houseNumber ?? "",
    landmark: address?.landmark ?? "",
    gpsCode: address?.gpsCode ?? "",
    deliveryInstructions: address?.deliveryInstructions ?? "",
  }));
  const [pin, setPin] = useState<Pin | null>(() =>
    address?.latitude != null && address.longitude != null
      ? { latitude: address.latitude, longitude: address.longitude, name: address.formattedAddress ?? null, placeId: address.placeId ?? null }
      : null,
  );
  // The pin says one place and the words may now say another. Whoever moved them decides.
  const [pinInDoubt, setPinInDoubt] = useState(false);
  const [main, setMain] = useState(address?.isDefault ?? addresses.length === 0);
  const [step, setStep] = useState(0);
  // Someone changing an address may go straight to the part that is wrong.
  const [reached, setReached] = useState(address ? STEPS.length - 1 : 0);
  const [errors, setErrors] = useState<AddressErrors>({});
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);
  // The API keeps an address only with a number proved by text message, as the rider will call it.
  const verification = usePhoneVerification(draft.phone, { linkToProfile: false, treatAsVerifiedIf: address?.phone });

  const set = (next: Partial<AddressDraft>) => {
    setDraft((current) => ({ ...current, ...next }));
    setErrors((current) => {
      const left = { ...current };
      for (const key of Object.keys(next)) delete left[key as keyof AddressErrors];
      return left;
    });
    setProblem("");
    if (pin && ("street" in next || "city" in next || "region" in next)) setPinInDoubt(true);
  };

  const goTo = (next: number) => {
    setStep(next);
    setReached((far) => Math.max(far, next));
    setProblem("");
  };

  /** The first of the steps up to `last` with something wrong in it, or -1. */
  const firstWrong = (last: number) => {
    const found = addressProblems(draft);
    if (!found.phone && !verification.isVerified) found.phone = "Verify this number first, with the code we text you.";
    const wrong = STEPS.findIndex(({ fields }, index) => index <= last && fields.some((field) => found[field]));
    const fields = wrong < 0 ? [] : STEPS[wrong].fields;
    setErrors(Object.fromEntries(fields.flatMap((field) => (found[field] ? [[field, found[field]]] : []))));
    if (wrong >= 0) {
      haptic.error();
      setStep(wrong);
      // The last step is long, and its field may be out of sight below the button.
      setProblem(wrong === STEPS.length - 1 ? found.gpsCode ?? "" : "");
    }
    return wrong;
  };

  const next = () => {
    if (firstWrong(step) >= 0) return;
    haptic.tap();
    goTo(step + 1);
  };

  const save = async () => {
    if (firstWrong(STEPS.length - 1) >= 0) return;
    if (pin && pinInDoubt) {
      goTo(STEPS.length - 1);
      setProblem("Say whether the pin is still right.");
      return;
    }
    setSaving(true);
    setProblem("");
    const sent = {
      label: draft.label.trim() || "Address",
      fullName: draft.fullName.trim(),
      phone: draft.phone.trim(),
      street: draft.street.trim(),
      region: draft.region,
      city: draft.city.trim(),
      area: text(draft.area),
      houseNumber: text(draft.houseNumber),
      landmark: text(draft.landmark),
      deliveryInstructions: text(draft.deliveryInstructions),
      gpsCode: draft.gpsCode.trim() ? normalizeGhanaGpsCode(draft.gpsCode) : null,
      latitude: pin?.latitude ?? null,
      longitude: pin?.longitude ?? null,
      formattedAddress: pin?.name ?? null,
      placeId: pin?.placeId ?? null,
      isDefault: main,
    };
    try {
      if (address) await updateAddress(address.id, sent);
      const id = address ? address.id : await addAddress(sent);
      haptic.success();
      if (id) onSaved(id);
    } catch (error) {
      haptic.error();
      setProblem(problemText(error, "We couldn’t save that address. Check your connection and try again."));
      setSaving(false);
    }
  };

  const last = step === STEPS.length - 1;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={address ? "Edit address" : "New address"}
      page={step}
      footer={
        <>
          <Notice tone="danger" message={problem} />
          {/* Someone changing an address goes between the parts by their names, so saving is always the one button. */}
          {last || address ? (
            <Button size="lg" full variant="accent" label={address ? "Save changes" : "Save address"} loading={saving} onPress={() => void save()} />
          ) : (
            <Button size="lg" full label="Next" onPress={next} />
          )}
        </>
      }
    >
      <View>
        <Steps at={step} reached={reached} onGo={(index) => (index > reached ? next() : goTo(index))} />
        {step === 0 ? (
          <>
            <RegionCityFields region={draft.region} city={draft.city} onChange={set} errors={errors} />
            <TextField
              label="Street"
              value={draft.street}
              onChangeText={(street) => set({ street })}
              autoComplete="street-address"
              textContentType="streetAddressLine1"
              maxLength={255}
              errorMessage={errors.street}
            />
            <TextField
              label="What is it near?"
              helperText="How a rider will actually find you."
              placeholder="eg. Blue filling station"
              value={draft.landmark}
              onChangeText={(landmark) => set({ landmark })}
              maxLength={255}
            />
          </>
        ) : step === 1 ? (
          <>
            <TextField
              label="Who is it for?"
              placeholder="Full name"
              value={draft.fullName}
              onChangeText={(fullName) => set({ fullName })}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
              errorMessage={errors.fullName}
            />
            <PhoneVerificationField
              label="Number the rider can call"
              value={draft.phone}
              onChangeText={(phone) => set({ phone: formatPhoneInput(phone) })}
              fieldError={errors.phone}
              verification={verification}
              onSendCode={async () => (await verification.handleSendCode()).success}
              onVerify={async (code) => {
                const result = await verification.handleVerify(code);
                if (result.success) haptic.success();
              }}
            />
          </>
        ) : (
          <>
            <TextField label="Name this place" placeholder="Home" value={draft.label} onChangeText={(label) => set({ label })} maxLength={80} containerStyle={styles.name} />
            <View style={styles.labels}>
              {LABELS.map((label) => (
                <Chip key={label} label={label} selected={draft.label === label} onPress={() => set({ label })} />
              ))}
            </View>
            <AddressPin
              pin={pin}
              inDoubt={pinInDoubt}
              onChange={(moved) => {
                setPin(moved);
                setPinInDoubt(false);
                setProblem("");
              }}
              onKeep={() => {
                setPinInDoubt(false);
                setProblem("");
              }}
            />
            <TextField label="Area" hint="Optional" placeholder="eg. East Legon" value={draft.area} onChangeText={(area) => set({ area })} maxLength={120} />
            <TextField label="House number" hint="Optional" placeholder="eg. 12B" value={draft.houseNumber} onChangeText={(houseNumber) => set({ houseNumber })} maxLength={40} />
            <TextField
              label="GhanaPost GPS"
              hint="Optional"
              placeholder="eg. GA-143-2301"
              value={draft.gpsCode}
              onChangeText={(gpsCode) => set({ gpsCode })}
              autoCapitalize="characters"
              autoCorrect={false}
              errorMessage={errors.gpsCode}
            />
            <TextField
              label="Note for the rider"
              hint="Optional"
              placeholder="eg. Call on arrival, blue gate"
              value={draft.deliveryInstructions}
              onChangeText={(deliveryInstructions) => set({ deliveryInstructions })}
              multiline
              maxLength={500}
            />
            <ToggleRow
              title="Choose it first at checkout"
              description={address?.isDefault ? "To change it, choose another address first" : undefined}
              value={main}
              disabled={address?.isDefault}
              onChange={setMain}
              style={styles.flush}
            />
          </>
        )}
      </View>
    </Sheet>
  );
}

/** Which step this is, and the way back to one already done. */
function Steps({ at, reached, onGo }: { at: number; reached: number; onGo: (step: number) => void }) {
  const { colors } = useTheme();
  return (
    <View style={styles.steps}>
      {STEPS.map(({ name }, index) => (
        <Press
          key={name}
          onPress={() => onGo(index)}
          accessibilityLabel={`Step ${index + 1} of ${STEPS.length}, ${name}`}
          accessibilityState={{ selected: index === at }}
          style={styles.step}
        >
          <View style={[styles.bar, { backgroundColor: index === at ? colors.accent : index <= reached ? colors.foreground : colors.line }]} />
          <Txt variant="label" weight={index === at ? "bold" : "medium"} color={index === at ? "foreground" : "muted"}>
            {name}
          </Txt>
        </Press>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: "row", gap: 8, marginBottom: 18 },
  step: { flex: 1, minHeight: 48, justifyContent: "center", gap: 8 },
  bar: { height: 6, borderRadius: 3 },
  name: { marginBottom: 10 },
  labels: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 22 },
  flush: { paddingHorizontal: 0 },
});
