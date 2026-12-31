import { useAuth } from "@/context/AuthContext";
import { useProfile, type Address } from "@/context/ProfileContext";
import { usePhoneVerification } from "@/hooks/usePhoneVerification";
import { streetToSend, tidyLandmark } from "@/utils/addressWords";
import { pinOf, type DeliveryPin } from "@/utils/delivery";
import { matchGhanaRegion } from "@/utils/ghanaLocations";
import { validateGhanaPhone } from "@/utils/phone";
import { useState } from "react";

type Found = "area" | "houseNumber" | "landmark" | "gpsCode" | "deliveryInstructions";
export type DeliverTo = Pick<Address, "fullName" | "phone" | "street" | "city" | "region" | Found>;
export type DeliverToErrors = Partial<Record<keyof DeliverTo, string>>;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Where this order goes: a saved address, or one typed for this order alone. Each keeps its own pin. */
export function useDeliverTo() {
  const { user } = useAuth();
  const { addresses, selectedAddress, setCheckoutAddressId, addAddress, updateAddress } = useProfile();
  const [elsewhere, setElsewhere] = useState(false);
  const [typed, setTyped] = useState<DeliverTo>(() => ({
    fullName: user?.full_name ?? "",
    phone: user?.phone_number ?? "",
    street: "",
    landmark: "",
    city: "",
    region: "",
  }));
  const [typedPin, setTypedPin] = useState<DeliveryPin | null>(null);
  /** Pins placed here for saved addresses, by address, in case saving one fails. */
  const [placed, setPlaced] = useState<Record<string, DeliveryPin>>({});
  const [keep, setKeep] = useState(true);
  const [showErrors, setShowErrors] = useState(false);
  // An address can only be saved against a phone proved by text message, so it is only offered then.
  const { isVerified: canKeep } = usePhoneVerification(typed.phone, { linkToProfile: false });

  const saved = elsewhere ? null : selectedAddress;
  const to = saved ?? typed;
  const errors: DeliverToErrors = {};
  if (!to.fullName.trim()) errors.fullName = "Enter who it is for";
  const phoneProblem = to.phone.trim() ? validateGhanaPhone(to.phone) : "Enter a phone number";
  if (phoneProblem) errors.phone = phoneProblem;
  const canCollect = Object.keys(errors).length === 0;
  if (!streetToSend(to)) errors.landmark = "Say what it is near, so the rider can find it";
  if (!matchGhanaRegion(to.region)) errors.region = "Choose a region";
  if (!to.city.trim()) errors.city = "Choose a city or town";

  return {
    to,
    saved,
    addresses,
    /** Fetching it from the shop needs only a name and a number. */
    canCollect,
    canDeliver: Object.keys(errors).length === 0,
    /** Shown once Pay has been pressed, not while someone is still typing. */
    errors: showErrors ? errors : {},
    revealErrors: () => setShowErrors(true),
    choose: (id: string) => {
      setElsewhere(false);
      setCheckoutAddressId(id);
    },
    chooseElsewhere: () => setElsewhere(true),
    typed,
    change: (next: Partial<DeliverTo>) => {
      setTyped((current) => ({ ...current, ...next }));
      // Another town: the pin is somewhere else now.
      if ("city" in next || "region" in next) setTypedPin(null);
    },
    pin: saved ? (placed[saved.id] ?? pinOf(saved)) : typedPin,
    /** Kept with a saved address, so it is only ever asked for once. */
    setPin: (pin: DeliveryPin) => {
      if (!saved) return setTypedPin(pin);
      setPlaced((current) => ({ ...current, [saved.id]: pin }));
      updateAddress(saved.id, pin).catch(() => undefined);
    },
    keep,
    setKeep,
    canKeep,
    /** Saves a typed address for next time. Resolves to false only if it was asked for and failed. */
    keepForNextTime: async () => {
      if (saved || !keep || !canKeep) return true;
      const street = streetToSend(typed);
      if (addresses.some((address) => same(address.street, street) && same(address.city, typed.city))) return true;
      const id = await addAddress({ ...typed, ...typedPin, street, landmark: tidyLandmark(typed.landmark ?? "") || null, label: typed.city.trim(), isDefault: addresses.length === 0 }).catch(() => null);
      return Boolean(id);
    },
  };
}

export type DeliverToState = ReturnType<typeof useDeliverTo>;
