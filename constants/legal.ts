import type { IconName } from "@/components/ui";
import { API_BASE_URL } from "@/constants/auth";

export { SUPPORT_EMAIL } from "@/constants/contact";
export { PRIVACY_POLICY, RETURNS_POLICY, SELL_ON_ODOS, TERMS_OF_SERVICE, type LegalDocument } from "@/constants/legalDocuments";

/** Where questions about the policies go. */
export const LEGAL_EMAIL = "odos.infos@gmail.com";

/** The pages the App Store listing points at sit next to the API. */
export const WEB_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, "");
export const PRIVACY_URL = `${WEB_BASE_URL}/privacy`;
export const TERMS_URL = `${WEB_BASE_URL}/terms`;

/**
 * The controls under "Your data". They let someone
 * act on the privacy policy, including the account deletion the App Store asks for.
 */
export type DataControl = {
  icon: IconName;
  label: string;
  description: string;
  href: string;
  destructive?: boolean;
};

export const DATA_CONTROLS: DataControl[] = [
  {
    icon: "user",
    label: "View and correct your details",
    description: "Name, phone, email and date of birth.",
    href: "/(root)/screens/profileScreens/CustomerProfile",
  },
  {
    icon: "bell",
    label: "Choose what you're notified about",
    description: "Order updates, deals and account alerts, each separately.",
    href: "/(root)/screens/profileScreens/personalization/Notification",
  },
  {
    icon: "sliders-horizontal",
    label: "Turn off personalisation",
    description: "Stop using your browsing to shape recommendations.",
    href: "/(root)/screens/profileScreens/personalization/Preferences",
  },
  {
    icon: "trash-2",
    label: "Delete your account",
    description: "Permanent. The screen shows what is removed before you confirm.",
    href: "/(root)/screens/profileScreens/Account/DeleteAccount",
    destructive: true,
  },
];

export const DELETION_NOTE = {
  title: "What deletion keeps",
  body: "Your personal details are removed. Past orders are kept without your name, because they are also the seller's record of the sale and are required for tax and accounting. Deletion is not possible while an order is still in progress or while money remains in your wallet. The app will tell you which applies.",
};
