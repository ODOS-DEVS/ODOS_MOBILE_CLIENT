import { Button, Sheet, Txt } from "@/components/ui";
import type { CheckoutProblem } from "@/utils/checkoutProblem";
import React from "react";

/** Why the order was refused, with the one change that would let it through. */
export function CheckoutProblemSheet({
  problem,
  unsure = false,
  onClose,
  onQuantity,
  onRemove,
  onRemoveVoucher,
  onReview,
  reviewLabel,
}: {
  problem: CheckoutProblem | null;
  /** The request got no answer, so nothing may be promised about the money. */
  unsure?: boolean;
  onClose: () => void;
  onQuantity: (key: string, quantity: number) => void;
  onRemove: (key: string) => void;
  onRemoveVoucher: () => void;
  onReview: () => void;
  reviewLabel: string;
}) {
  // Keeps its words while the sheet slides away.
  const [shown, setShown] = React.useState(problem);
  if (problem && problem !== shown) setShown(problem);
  const { fix, lineKey, message } = shown ?? { message: "" };
  const then = (act: () => void) => () => {
    act();
    onClose();
  };

  return (
    <Sheet
      open={Boolean(problem)}
      onClose={onClose}
      title={unsure ? "We lost the connection" : "Your order wasn't placed"}
      footer={
        <>
          {fix?.kind === "setQuantity" && lineKey ? (
            <Button full size="lg" variant="accent" label={`Change to ${fix.quantity}`} onPress={then(() => onQuantity(lineKey, fix.quantity))} />
          ) : fix?.kind === "remove" && lineKey ? (
            <Button full size="lg" variant="accent" label="Remove it from my order" onPress={then(() => onRemove(lineKey))} />
          ) : fix?.kind === "removeVoucher" ? (
            <Button full size="lg" variant="accent" label="Remove the promo code" onPress={then(onRemoveVoucher)} />
          ) : null}
          <Button full size="lg" variant={fix ? "ghost" : "accent"} label={reviewLabel} onPress={then(onReview)} />
        </>
      }
    >
      <Txt>{message}</Txt>
      {unsure ? null : (
        <Txt variant="small" color="muted">
          You haven&apos;t been charged.
        </Txt>
      )}
    </Sheet>
  );
}
