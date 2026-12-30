import { confirm } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useCallback } from "react";

/** Asks first, always, in the phone's own dialog. */
export function useLogOut() {
  const { user, signOut, signOutEverywhere, isSigningOut } = useAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const email = user?.email;

  const logOut = useCallback(async () => {
    const sure = await confirm({
      title: "Log out of ODOS?",
      message: `${email ? `You’re logged in as ${email}. ` : ""}You can always log back in.`,
      confirmLabel: "Log out",
      destructive: true,
    });
    if (!sure) return;
    void signOut();
    showSuccessToast("You’re logged out");
  }, [email, showSuccessToast, signOut]);

  const logOutEverywhere = useCallback(async () => {
    const sure = await confirm({
      title: "Log out on all devices?",
      message:
        "Every phone and browser logged in to your account gets logged out at once, including this one. Change your password too if someone else knows it.",
      confirmLabel: "Log out everywhere",
      destructive: true,
    });
    if (!sure) return;
    const result = await signOutEverywhere();
    if (result.success) showSuccessToast("You’re logged out on all devices");
    else showErrorToast(result.fieldErrors?.general ?? "We couldn’t do that. Check your connection and try again.");
  }, [showErrorToast, showSuccessToast, signOutEverywhere]);

  return { logOut, logOutEverywhere, isLoggingOutEverywhere: isSigningOut };
}
