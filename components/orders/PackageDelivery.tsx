import { HandoverCode, LiveDelivery } from "@/components/tracking";
import type { TrackingState } from "@/hooks/useDeliveryTracking";
import type { PackageView } from "@/utils/orderView";
import React from "react";

/**
 * The rider bringing one package, live: the map, when they arrive, the code for them at the door
 * and a way to call them.
 */
export function PackageDelivery({ pkg, tracking }: { pkg: PackageView; tracking: TrackingState }) {
  const { delivery } = pkg;
  if (!delivery) return null;
  return (
    <LiveDelivery
      audience="shopper"
      status={delivery.status}
      etaMinutes={delivery.etaMinutes}
      tracking={tracking}
      rider={{ name: delivery.riderFirstName, phone: delivery.riderPhone, vehicleType: delivery.vehicleType }}
      storeName={pkg.storeName}
      code={(status) =>
        // Tracking hears of the handover first, and the code is spent from then on.
        status !== "delivered" && delivery.dropoffCode ? (
          <HandoverCode
            label="Your drop-off code"
            code={delivery.dropoffCode}
            now={status === "arrived_at_customer" || status === "delivery_verification"}
            instruction="Give this code to the rider when your order arrives. Don't share it before then."
          />
        ) : null
      }
    />
  );
}
