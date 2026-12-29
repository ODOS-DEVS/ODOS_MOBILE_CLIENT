import { AddressPin, type Pin } from "@/components/account/AddressPin";
import { Button, haptic, Notice, Rule, Sheet, TextField, ToggleRow } from "@/components/ui";
import PhoneVerificationField from "@/components/profile/PhoneVerificationField";
import { RegionCityFields } from "@/components/vendor/RegionCityFields";
import { useAuth } from "@/context/AuthContext";
import { useProfile, type Address } from "@/context/ProfileContext";
import { usePhoneVerification } from "@/hooks/usePhoneVerification";
import { addressProblems, type AddressDraft, type AddressErrors } from "@/utils/addressForm";
import { matchGhanaRegion } from "@/utils/ghanaLocations";
import { normalizeGhanaGpsCode } from "@/utils/location";
import { formatPhoneInput } from "@/utils/phone";
import { problemText } from "@/utils/problemText";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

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
  return (
    <Sheet open={open} onClose={onClose} title={address ? "Edit address" : "New address"}>
      {/* Started afresh each time, so nothing typed for one address turns up in another. */}
      {open ? <AddressForm key={address?.id ?? "new"} address={address} onSaved={onSaved} /> : null}
    </Sheet>
  );
}

function AddressForm({ address, onSaved }: { address: Address | null; onSaved: (id: string) => void }) {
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

  const save = async () => {
    const found = addressProblems(draft);
    if (!found.phone && !verification.isVerified) found.phone = "Verify this number first, with the code we text you.";
    setErrors(found);
    if (Object.keys(found).length) {
      haptic.error();
      // The field itself may be scrolled out of sight.
      setProblem(Object.values(found)[0]);
      return;
    }
    if (pin && pinInDoubt) {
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

  return (
    <View>
      <TextField label="Label" placeholder="Home, Office…" value={draft.label} onChangeText={(label) => set({ label })} maxLength={80} />
      <TextField
        label="Full name"
        value={draft.fullName}
        onChangeText={(fullName) => set({ fullName })}
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        errorMessage={errors.fullName}
      />
      <PhoneVerificationField
        value={draft.phone}
        onChangeText={(phone) => set({ phone: formatPhoneInput(phone) })}
        fieldError={errors.phone}
        verification={verification}
        onSendCode={async () => {
          await verification.handleSendCode();
        }}
        onVerify={async (code) => {
          const result = await verification.handleVerify(code);
          if (result.success) haptic.success();
        }}
      />
      <RegionCityFields region={draft.region} city={draft.city} onChange={set} errors={errors} />
      <TextField
        label="Street address"
        value={draft.street}
        onChangeText={(street) => set({ street })}
        autoComplete="street-address"
        textContentType="streetAddressLine1"
        maxLength={255}
        errorMessage={errors.street}
      />
      <TextField
        label="Landmark"
        helperText="How a rider will actually find you."
        placeholder="eg. Opposite the filling station"
        value={draft.landmark}
        onChangeText={(landmark) => set({ landmark })}
        maxLength={255}
      />
      <TextField label="Area or neighbourhood" hint="Optional" placeholder="eg. East Legon" value={draft.area} onChangeText={(area) => set({ area })} maxLength={120} />
      <TextField label="House or building number" hint="Optional" placeholder="eg. 12B" value={draft.houseNumber} onChangeText={(houseNumber) => set({ houseNumber })} maxLength={40} />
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
        label="Delivery instructions"
        hint="Optional"
        placeholder="eg. Call on arrival, blue gate"
        value={draft.deliveryInstructions}
        onChangeText={(deliveryInstructions) => set({ deliveryInstructions })}
        multiline
        maxLength={500}
      />
      <AddressPin
        pin={pin}
        inDoubt={pinInDoubt}
        onChange={(next) => {
          setPin(next);
          setPinInDoubt(false);
          setProblem("");
        }}
        onKeep={() => {
          setPinInDoubt(false);
          setProblem("");
        }}
      />
      <Rule style={styles.rule} />
      <ToggleRow
        title="Use as my default"
        description={address?.isDefault ? "To change it, make another address your default" : "Chosen for you at checkout"}
        value={main}
        disabled={address?.isDefault}
        onChange={setMain}
        style={styles.flush}
      />
      <Notice tone="danger" message={problem} style={styles.problem} />
      <Button size="lg" full label="Save address" loading={saving} onPress={() => void save()} style={styles.save} />
    </View>
  );
}

const styles = StyleSheet.create({
  rule: { marginTop: 20 },
  flush: { paddingHorizontal: 0 },
  problem: { marginTop: 8 },
  save: { marginTop: 16 },
});
