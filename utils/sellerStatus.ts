import type { BadgeTone, IconName } from "@/components/ui";
import type { BusinessOffering } from "@/types/store";
import type { VendorStatus } from "@/types/vendor";

export type SellerStatusCopy = { label: string; tone: BadgeTone; icon: IconName; title: string; body: string };

const work = (offerings: BusinessOffering[] = ["products"]) =>
  !offerings.includes("services") ? "list products, take orders" : offerings.includes("products") ? "list products and services, take orders and bookings" : "list your services, take bookings";

/** The website's words for where an application stands. */
export function sellerStatusCopy(status: VendorStatus, { reason, submittedAt, offerings }: { reason?: string | null; submittedAt?: string | null; offerings?: BusinessOffering[] } = {}): SellerStatusCopy {
  const when = submittedAt ? new Date(submittedAt) : null;
  const dated = when && !Number.isNaN(when.getTime()) ? ` from ${when.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}` : "";
  switch (status) {
    case "approved":
      return { label: "Approved", tone: "success", icon: "store", title: "Your shop is open", body: `You can ${work(offerings)} and withdraw your earnings.` };
    case "pending":
    case "under_review":
      return {
        label: "Waiting for review",
        tone: "warning",
        icon: "clock",
        title: "Your application is being reviewed",
        body: `We have your application${dated}. Our team checks your business details and certificate, and we email you the decision. You don’t need to apply again while you wait.`,
      };
    case "rejected":
      return {
        label: "Needs changes",
        tone: "danger",
        icon: "pencil",
        title: "Your application needs changes",
        body: reason
          ? "Applying again reopens the form with your answers still in it, so you only need to change what is mentioned here."
          : "Our team asked for changes but did not leave a note. Write to us and we will tell you exactly what we need.",
      };
    case "suspended":
      return {
        label: "Suspended",
        tone: "danger",
        icon: "lock",
        title: "Your seller account is suspended",
        body: reason
          ? "Your shop is closed and you can’t take new orders while this lasts."
          : "Your shop is closed and you can’t take new orders while this lasts. Contact support and we will explain why and what it takes to reopen.",
      };
    default:
      return { label: "Not applied", tone: "neutral", icon: "store", title: "Start selling on ODOS", body: "Apply for a seller account to open your shop, list products and take orders." };
  }
}
