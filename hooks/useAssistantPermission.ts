import { readDevice, writeDevice } from "@/utils/deviceStorage";
import { useCallback, useState } from "react";

/** Whether this person, on this phone, has said yes to an outside AI service reading what they send. */
export function useAssistantPermission(userId?: string | null) {
  // Letters, numbers, dots, dashes and underscores only: phones refuse anything else in a key.
  const key = `odos_assistant_allowed_${userId ?? "guest"}`;
  const [justAllowed, setJustAllowed] = useState<string | null>(null);

  const allow = useCallback(() => {
    writeDevice(key, "yes");
    setJustAllowed(key);
  }, [key]);

  return { allowed: justAllowed === key || readDevice(key) === "yes", allow };
}
