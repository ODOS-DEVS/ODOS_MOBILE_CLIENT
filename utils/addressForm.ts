import { realStreet, tidyLandmark } from "@/utils/addressWords";
import { looksLikeGhanaGpsCode } from "@/utils/ghanaGpsCode";
import { validateGhanaPhone } from "@/utils/phone";

export type AddressDraft = {
  label: string;
  fullName: string;
  phone: string;
  street: string;
  region: string;
  city: string;
  area: string;
  houseNumber: string;
  landmark: string;
  gpsCode: string;
  deliveryInstructions: string;
};

export type AddressErrors = Partial<Record<keyof AddressDraft, string>>;

/** The API's own rules, said before it has to. */
export function addressProblems(draft: AddressDraft): AddressErrors {
  const errors: AddressErrors = {};
  if (draft.fullName.trim().length < 2) errors.fullName = "Enter who it is for.";
  const phone = draft.phone.trim() ? validateGhanaPhone(draft.phone) : "Enter a phone number.";
  if (phone) errors.phone = phone;
  // Most places are found by what they are near. A street does instead, for someone who has one.
  if (!tidyLandmark(draft.landmark) && realStreet(draft).length < 3) errors.landmark = "Say what it is near, so the rider can find it.";
  if (!draft.region) errors.region = "Choose a region.";
  if (draft.city.trim().length < 2) errors.city = "Choose a city or town.";
  if (draft.gpsCode.trim() && !looksLikeGhanaGpsCode(draft.gpsCode)) errors.gpsCode = "A GhanaPost GPS code looks like GA-143-2301.";
  return errors;
}
