import { ResultView } from "@/components/payment/ResultView";
import { usePaymentCheck } from "@/components/payment/usePaymentCheck";
import { Button, formatMoney, haptic } from "@/components/ui";
import { useProfile } from "@/context/ProfileContext";
import { useBlockBackNavigation } from "@/hooks/useBlockBackNavigation";
import { verifyWalletTopupRequest } from "@/services/checkoutService";
import type { WalletTopupVerification } from "@/types/order";
import { paymentOutcome } from "@/utils/paymentOutcome";
import { forgetPendingPayment } from "@/utils/pendingPayment";
import { router } from "expo-router";
import React, { useCallback, useEffect } from "react";

const outcomeOf = (answer: WalletTopupVerification) => paymentOutcome(answer.status);
const openWallet = () => router.replace("/(root)/screens/profileScreens/Account/Wallet");

/** What became of a wallet top-up. Asking is also what adds the money to the wallet. */
export function TopUpResult({ reference, token }: { reference: string; token: string }) {
  const { refreshProfileData } = useProfile();
  const check = useCallback(() => verifyWalletTopupRequest(token, reference), [reference, token]);
  const { answer, outcome, error, isChecking, again } = usePaymentCheck(check, outcomeOf);
  useBlockBackNavigation(!outcome && !error);

  useEffect(() => {
    if (!outcome || outcome === "waiting") return;
    forgetPendingPayment(reference);
    if (outcome !== "paid") return;
    haptic.success();
    void refreshProfileData();
  }, [outcome, reference, refreshProfileData]);

  const wallet = (primary: boolean) => (
    <Button full size="lg" variant={primary ? "accent" : "outline"} label="Back to your wallet" onPress={openWallet} />
  );

  if (!answer && !error) {
    return <ResultView tone="waiting" title="Confirming your top-up…" message="This only takes a moment. Please keep the app open." actions={wallet(false)} />;
  }
  if (!answer) {
    return (
      <ResultView
        tone="warning"
        title="We couldn't confirm your top-up"
        message="If you were charged, it will appear in your wallet shortly."
        actions={
          <>
            <Button full size="lg" variant="accent" label="Check again" loading={isChecking} onPress={() => void again()} />
            {wallet(false)}
          </>
        }
      />
    );
  }
  if (outcome === "paid") {
    const balance = answer.wallet?.available_balance;
    return (
      <ResultView
        tone="good"
        title={`${formatMoney(answer.amount)} added`}
        message={balance == null ? "It's in your ODOS wallet." : `Your ODOS wallet now has ${formatMoney(balance)}.`}
        actions={wallet(true)}
      />
    );
  }
  if (outcome === "waiting") {
    return (
      <ResultView
        tone="waiting"
        title="Waiting for your top-up"
        message="Approve the prompt on your phone. You can leave this page; the money is still added when it comes through."
        actions={
          <>
            <Button full size="lg" variant="accent" label="Check now" loading={isChecking} onPress={() => void again()} />
            {wallet(false)}
          </>
        }
      />
    );
  }
  return (
    <ResultView
      tone="warning"
      title="Top-up not completed"
      message={answer.message || "That top-up didn't go through, and you haven't been charged."}
      actions={wallet(true)}
    />
  );
}
