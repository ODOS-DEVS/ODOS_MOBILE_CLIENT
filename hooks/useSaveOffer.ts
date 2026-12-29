import { useToast } from "@/context/ToastContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useVouchers, type StoreVoucherOffer } from "@/hooks/useVouchers";
import { problemText } from "@/utils/problemText";
import { router } from "expo-router";
import { useCallback, useState } from "react";

/** Saving a code to the wallet, and going there to use it. */
export function useSaveOffer() {
  const { vouchers, claimVoucher } = useVouchers();
  const { requireAuth } = useRequireAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const isSaved = useCallback(
    (offer: StoreVoucherOffer) => offer.claimed || vouchers.some((voucher) => voucher.id === offer.id && voucher.status === "active"),
    [vouchers],
  );

  const save = async (offer: StoreVoucherOffer) => {
    if (!requireAuth({ title: "Log in to save this offer", message: "Saved offers wait in your wallet until you check out." })) return;
    setBusyId(offer.id);
    try {
      await claimVoucher(offer.id);
      showSuccessToast("Offer saved to your wallet");
    } catch (error) {
      showErrorToast(problemText(error, "We couldn't save that offer. Try again."));
    } finally {
      setBusyId(null);
    }
  };

  const use = (offer: StoreVoucherOffer) =>
    router.push({ pathname: "/(root)/screens/profileScreens/Account/Vouchers", params: { fromCheckout: "0", highlightCode: offer.code } });

  return { busyId, isSaved, save, use };
}
