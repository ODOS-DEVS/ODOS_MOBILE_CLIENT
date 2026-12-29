import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import type { ProfileUpdatePayload } from "@/types/auth";
import { useCallback, useState } from "react";

/**
 * Settings that save as they are flipped. The switch moves at once and goes
 * back, with a word about it, when the server didn't get it.
 */
export function useProfileSwitch() {
  const { updateProfile } = useAuth();
  const { showErrorToast } = useToast();
  const [waiting, setWaiting] = useState<ProfileUpdatePayload>({});

  const save = useCallback(
    async (change: ProfileUpdatePayload) => {
      setWaiting((all) => ({ ...all, ...change }));
      const result = await updateProfile(change);
      setWaiting((all) => {
        const left = { ...all };
        // One flipped again since then has its own answer coming.
        for (const key of Object.keys(change) as (keyof ProfileUpdatePayload)[]) {
          if (left[key] === change[key]) delete left[key];
        }
        return left;
      });
      if (!result.success) showErrorToast(result.fieldErrors?.general ?? "We couldn’t save that. Try again.");
      return result.success;
    },
    [showErrorToast, updateProfile],
  );

  /** What a switch should show: the change on its way, or else what is saved. */
  const shown = useCallback(
    (key: keyof ProfileUpdatePayload, saved: boolean) => (waiting[key] as boolean | undefined) ?? saved,
    [waiting],
  );

  return { save, shown };
}
