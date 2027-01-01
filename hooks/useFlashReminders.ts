import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import type { FlashSaleEventItem } from "@/hooks/useFlashSaleEvents";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { problemText } from "@/utils/problemText";
import { fetchMyFlashReminders, setFlashReminder, unsetFlashReminder } from "@/services/flashReminderService";
import { useEffect, useState } from "react";

const NONE: ReadonlySet<string> = new Set();

/** Which coming sales this shopper asked to be told about. */
export function useFlashReminders() {
  const { user } = useAuth();
  const { requireAuth } = useRequireAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const userId = user?.id;
  const [asked, setAsked] = useState<{ userId?: string; ids: ReadonlySet<string> }>({ ids: NONE });
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) return;
    let live = true;
    void fetchMyFlashReminders().then((ids) => {
      if (live) setAsked({ userId, ids: new Set(ids) });
    });
    return () => {
      live = false;
    };
  }, [userId]);

  // Someone else's answers do not outlive a sign-out.
  const ids = asked.userId === userId ? asked.ids : NONE;

  const toggle = async (event: FlashSaleEventItem) => {
    if (!requireAuth({ title: "Log in to be reminded", message: "We’ll tell you just before the sale starts." })) return;
    const on = ids.has(event.id);
    setBusyId(event.id);
    try {
      await (on ? unsetFlashReminder(event.id) : setFlashReminder(event.id));
      const next = new Set(ids);
      if (on) next.delete(event.id);
      else next.add(event.id);
      setAsked({ userId, ids: next });
      showSuccessToast(on ? "Reminder removed" : "We’ll remind you just before it starts");
    } catch (error) {
      showErrorToast(problemText(error, "We couldn't change that reminder. Try again."));
    } finally {
      setBusyId(null);
    }
  };

  return { isAsked: (id: string) => ids.has(id), busyId, toggle };
}
