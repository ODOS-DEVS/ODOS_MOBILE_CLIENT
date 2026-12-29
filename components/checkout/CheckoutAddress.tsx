import { ChoiceRow } from "@/components/checkout/ChoiceRow";
import { Step } from "@/components/checkout/Step";
import type { DeliverToState } from "@/components/checkout/useDeliverTo";
import { Button, TextField, ToggleRow, Txt } from "@/components/ui";
import { RegionCityFields } from "@/components/vendor/RegionCityFields";
import { formatPhoneInput } from "@/utils/phone";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

export function CheckoutAddress({
  state,
  notes,
  onNotes,
}: {
  state: DeliverToState;
  notes: string;
  onNotes: (next: string) => void;
}) {
  const { addresses, saved, typed, errors, change } = state;
  const manage = () =>
    router.push({ pathname: "/(root)/screens/profileScreens/Account/Addresses", params: { fromCheckout: "1" } });

  return (
    <Step number={1} title="Delivery address">
      {addresses.length > 0 ? (
        <View accessibilityRole="radiogroup" accessibilityLabel="Delivery address" style={styles.choices}>
          {addresses.map((address) => (
            <ChoiceRow
              key={address.id}
              title={address.label || address.fullName}
              badge={address.isDefault ? "Default" : undefined}
              detail={`${address.fullName}\n${[address.street, address.city, address.region].filter(Boolean).join(", ")}`}
              selected={saved?.id === address.id}
              onPress={() => state.choose(address.id)}
            />
          ))}
          <ChoiceRow
            title="Deliver somewhere else"
            detail="Use a one-off address for this order"
            selected={!saved}
            onPress={state.chooseElsewhere}
          />
          <Button label="Manage addresses" variant="ghost" size="sm" onPress={manage} style={styles.start} />
        </View>
      ) : null}

      {saved ? null : (
        <View>
          <TextField
            label="Full name"
            value={typed.fullName}
            onChangeText={(fullName) => change({ fullName })}
            errorMessage={errors.fullName}
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
          />
          <TextField
            label="Phone number"
            value={typed.phone}
            onChangeText={(phone) => change({ phone: formatPhoneInput(phone) })}
            errorMessage={errors.phone}
            placeholder="024 123 4567"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
          />
          <TextField
            label="Street address"
            value={typed.street}
            onChangeText={(street) => change({ street })}
            errorMessage={errors.street}
            autoComplete="street-address"
            textContentType="streetAddressLine1"
          />
          <RegionCityFields region={typed.region} city={typed.city} onChange={change} errors={errors} />
          {state.canKeep ? (
            <ToggleRow title="Save this address for next time" value={state.keep} onChange={state.setKeep} style={styles.toggle} />
          ) : (
            <Txt variant="small" color="muted" style={styles.hint}>
              To save addresses for next time, verify this phone number in your account&apos;s addresses.
            </Txt>
          )}
        </View>
      )}

      <TextField
        label="Delivery notes"
        hint="Optional"
        value={notes}
        onChangeText={onNotes}
        placeholder="Landmark, gate code, leave with security…"
        maxLength={500}
        multiline
        numberOfLines={2}
        containerStyle={styles.last}
      />
    </Step>
  );
}

const styles = StyleSheet.create({
  choices: { gap: 10 },
  start: { alignSelf: "flex-start" },
  toggle: { paddingHorizontal: 0 },
  hint: { marginBottom: 14 },
  last: { marginBottom: 0 },
});
