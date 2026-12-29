import { looksLikeGhanaGpsCode } from "@/utils/location";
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
  if (draft.street.trim().length < 3) errors.street = "Enter the street.";
  if (!draft.region) errors.region = "Choose a region.";
  if (draft.city.trim().length < 2) errors.city = "Choose a city or town.";
  if (draft.gpsCode.trim() && !looksLikeGhanaGpsCode(draft.gpsCode)) errors.gpsCode = "A GhanaPost GPS code looks like GA-143-2301.";
  return errors;
}
