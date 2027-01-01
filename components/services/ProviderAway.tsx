import { Notice } from "@/components/ui";
import React from "react";

/** Says why there is nothing to book, in the provider's own words where they left some. */
export function ProviderAway({ name, message }: { name: string; message: string | null }) {
  return <Notice tone="warning" title={`${name} isn’t taking bookings right now`} message={message ?? "They’re on vacation. You can still ask about a job or send a message, and book once they’re back."} />;
}
