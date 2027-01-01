import { confirm } from "@/components/ui";
import { usePreventRemove } from "expo-router";

/** Asks before a page with unsaved work is left. */
export function useUnsavedGuard(dirty: boolean, message: string) {
  usePreventRemove(dirty, ({ repeat }) => {
    void confirm({ title: "Leave without saving?", message, confirmLabel: "Leave", destructive: true }).then((leave) => {
      if (leave) repeat();
    });
  });
}
