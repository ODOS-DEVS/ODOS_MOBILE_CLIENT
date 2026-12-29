import { useAuth } from "@/context/AuthContext";
import { useProfile, type Address } from "@/context/ProfileContext";
import { usePhoneVerification } from "@/hooks/usePhoneVerification";
import { matchGhanaRegion } from "@/utils/ghanaLocations";
import { validateGhanaPhone } from "@/utils/phone";
import { useState } from "react";

export type DeliverTo = Pick<Address, "fullName" | "phone" | "street" | "city" | "region">;
export type DeliverToErrors = Partial<Record<keyof DeliverTo, string>>;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Where this order goes: a saved address, or one typed for this order alone. */
export function useDeliverTo() {
  const { user } = useAuth();
  const { addresses, selectedAddress, setCheckoutAddressId, addAddress } = useProfile();
  const [elsewhere, setElsewhere] = useState(false);
  const [typed, setTyped] = useState<DeliverTo>(() => ({
    fullName: user?.full_name ?? "",
    phone: user?.phone_number ?? "",
    street: "",
    city: "",
    region: "",
  }));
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
  if (!to.street.trim()) errors.street = "Enter the street or a landmark";
  if (!matchGhanaRegion(to.region)) errors.region = "Choose a region";
  if (!to.city.trim()) errors.city = "Choose a city or town";

  return {
    to,
    saved,
    addresses,
    isComplete: Object.keys(errors).length === 0,
    /** Shown once Pay has been pressed, not while someone is still typing. */
    errors: showErrors ? errors : {},
    revealErrors: () => setShowErrors(true),
    choose: (id: string) => {
      setElsewhere(false);
      setCheckoutAddressId(id);
    },
    chooseElsewhere: () => setElsewhere(true),
    typed,
    change: (next: Partial<DeliverTo>) => setTyped((current) => ({ ...current, ...next })),
    keep,
    setKeep,
    canKeep,
    /** Saves a typed address for next time. Resolves to false only if it was asked for and failed. */
    keepForNextTime: async () => {
      if (saved || !keep || !canKeep) return true;
      if (addresses.some((address) => same(address.street, typed.street) && same(address.city, typed.city))) return true;
      const id = await addAddress({ ...typed, label: typed.city.trim(), isDefault: addresses.length === 0 }).catch(() => null);
      return Boolean(id);
    },
  };
}

export type DeliverToState = ReturnType<typeof useDeliverTo>;
