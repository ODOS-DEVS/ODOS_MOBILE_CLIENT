import { Choice, ChoiceGroup } from "@/components/vendor/orders/Choice";
import type { ServiceLocationMode } from "@/types/service";
import { placeLabel } from "@/utils/serviceBookings";
import React from "react";

/** Only the ways this provider works. One way needs no question, so it is chosen already. */
export function WherePicker({ modes, value, onChange }: { modes: ServiceLocationMode[]; value: ServiceLocationMode | null; onChange: (mode: ServiceLocationMode) => void }) {
  return (
    <ChoiceGroup title="Where" titleHidden>
      {modes.map((mode, index) => (
        <Choice key={mode} first={index === 0} label={placeLabel(mode) ?? mode} picked={mode === value} onPick={() => onChange(mode)} />
      ))}
    </ChoiceGroup>
  );
}
