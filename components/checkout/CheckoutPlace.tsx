import { ChoiceRow } from "@/components/checkout/ChoiceRow";
import { PickRow } from "@/components/checkout/PickRow";
import type { DeliverToState } from "@/components/checkout/useDeliverTo";
import { Button, Icon, Sheet, TextField, ToggleRow, Txt } from "@/components/ui";
import { RegionCityFields } from "@/components/vendor/RegionCityFields";
import { useTheme } from "@/context/ThemeContext";
import { formatPhoneInput } from "@/utils/phone";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** The server keeps no more than this. */
const MOST_NOTES = 280;

/** Where it goes, and who it is for. Someone who collects is only asked who they are. */
export function CheckoutPlace({
  state,
  collecting,
  notes,
  onNotes,
  onMark,
}: {
  state: DeliverToState;
  collecting: boolean;
  notes: string;
  onNotes: (next: string) => void;
  onMark: () => void;
}) {
  const { colors } = useTheme();
  const { addresses, saved, typed, errors, change, pin } = state;
  const [isChoosing, setIsChoosing] = useState(false);
  const [isNoting, setIsNoting] = useState(false);
  const where = saved ? [saved.street, saved.city].filter(Boolean).join(", ") : "";

  const manage = () => {
    setIsChoosing(false);
    router.push({ pathname: "/(root)/screens/profileScreens/Account/Addresses", params: { fromCheckout: "1" } });
  };

  return (
    <View style={styles.block}>
      <Txt variant="heading">{collecting ? "Who will collect it?" : "Where should it come?"}</Txt>
      {addresses.length > 0 ? (
        <PickRow
          lead={<Icon name={collecting ? "user" : "map-pin"} size={24} color={colors.foreground} />}
          title={saved ? (collecting ? saved.fullName : saved.label || saved.fullName) : collecting ? "Someone else" : "Somewhere else"}
          detail={saved ? (collecting ? saved.phone : `${where}\n${saved.fullName}, ${saved.phone}`) : "Just for this order"}
          hint="Shows your other addresses"
          onPress={() => setIsChoosing(true)}
        />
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
          {collecting ? null : (
            <>
              <TextField
                label="Street or landmark"
                value={typed.street}
                onChangeText={(street) => change({ street })}
                errorMessage={errors.street}
                autoComplete="street-address"
                textContentType="streetAddressLine1"
              />
              <RegionCityFields region={typed.region} city={typed.city} onChange={change} errors={errors} />
              {state.canKeep ? <ToggleRow title="Save this address for next time" value={state.keep} onChange={state.setKeep} style={styles.flush} /> : null}
            </>
          )}
        </View>
      )}

      {collecting ? null : (
        <View style={styles.small}>
          {pin ? <Button size="sm" variant="outline" icon="map-pin" label="Move the pin" onPress={onMark} /> : null}
          {isNoting || notes ? null : <Button size="sm" variant="outline" icon="plus" label="Note for the rider" onPress={() => setIsNoting(true)} />}
        </View>
      )}
      {!collecting && (isNoting || notes) ? (
        <TextField
          label="Note for the rider"
          value={notes}
          onChangeText={onNotes}
          autoFocus={!notes}
          placeholder="Blue gate, call when you arrive"
          maxLength={MOST_NOTES}
          multiline
          numberOfLines={2}
          containerStyle={styles.last}
        />
      ) : null}

      <Sheet open={isChoosing} onClose={() => setIsChoosing(false)} title={collecting ? "Who will collect it?" : "Where should it come?"} footer={<Button full variant="ghost" label="Manage my addresses" onPress={manage} />}>
        <View accessibilityRole="radiogroup" accessibilityLabel="Address" style={styles.choices}>
          {addresses.map((address) => (
            <ChoiceRow
              key={address.id}
              title={address.label || address.fullName}
              badge={address.isDefault ? "Default" : undefined}
              detail={`${[address.street, address.city].filter(Boolean).join(", ")}\n${address.fullName}, ${address.phone}`}
              selected={saved?.id === address.id}
              onPress={() => {
                state.choose(address.id);
                setIsChoosing(false);
              }}
            />
          ))}
          <ChoiceRow
            title={collecting ? "Someone else" : "Somewhere else"}
            detail="Just for this order"
            selected={!saved}
            onPress={() => {
              state.chooseElsewhere();
              setIsChoosing(false);
            }}
          />
        </View>
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { gap: 14 },
  choices: { gap: 10 },
  flush: { paddingHorizontal: 0 },
  small: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  last: { marginBottom: 0 },
});
