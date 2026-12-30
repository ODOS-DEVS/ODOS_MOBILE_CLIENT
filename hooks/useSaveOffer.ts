import { useCart } from "@/context/CartContext";
import { useProfile } from "@/context/ProfileContext";
import { useToast } from "@/context/ToastContext";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import { useVouchers, type StoreVoucherOffer } from "@/hooks/useVouchers";
import { problemText } from "@/utils/problemText";
import { router } from "expo-router";
import { useCallback, useState } from "react";

/** Keeps a code for checkout, then goes where it can be spent unless the shopper is there already. */
export function useOfferAtCheckout({ stay = false } = {}) {
  const { showInfoToast } = useToast();
  const { setCheckoutVoucherCode } = useProfile();
  const { cartItemCount } = useCart();
  return ({ code, storeId }: { code: string; storeId?: string | null }) => {
    setCheckoutVoucherCode(code);
    showInfoToast(`We'll apply ${code} at checkout`);
    if (stay) return;
    if (cartItemCount > 0) router.navigate("/(root)/(tabs)/cart");
    else if (storeId) router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: storeId } });
    else router.push("/(root)/screens/products");
  };
}

/** Saving a code to the shopper's vouchers, and using it. */
export function useSaveOffer({ stay = false } = {}) {
  const use = useOfferAtCheckout({ stay });
  const { vouchers, claimVoucher } = useVouchers();
  const { requireAuth } = useRequireAuth();
  const { showSuccessToast, showErrorToast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);

  const isSaved = useCallback(
    (offer: StoreVoucherOffer) => offer.claimed || vouchers.some((voucher) => voucher.id === offer.id && voucher.status === "active"),
    [vouchers],
  );

  const save = async (offer: StoreVoucherOffer) => {
    if (!requireAuth({ title: "Log in to save this offer", message: "Saved offers wait in your vouchers until you check out." })) return;
    setBusyId(offer.id);
    try {
      await claimVoucher(offer.id);
      showSuccessToast("Saved to your vouchers");
    } catch (error) {
      showErrorToast(problemText(error, "We couldn't save that offer. Try again."));
    } finally {
      setBusyId(null);
    }
  };

  return { busyId, isSaved, save, use };
}
