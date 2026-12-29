import { Button, Notice } from "@/components/ui";
import { useStoreStore } from "@/stores/storeStore";
import { router } from "expo-router";
import React from "react";

/** Whether the shop still lacks its badge. False until the profile has been read. */
export function useUnverifiedShop() {
  const status = useStoreStore((state) => state.storeProfile?.verificationStatus);
  return status !== undefined && status !== "verified" ? status : null;
}

/** Says before the form is filled in that only verified shops can take part. */
export function VerifyFirst() {
  const status = useUnverifiedShop();
  if (!status) return null;
  const waiting = status === "pending";
  return (
    <Notice
      tone="warning"
      title="Only verified shops can take part"
      message={
        waiting
          ? "We are reading your business certificate. You can enter products as soon as your shop is verified."
          : "Add your business certificate to your store profile and we’ll review it."
      }
      action={waiting ? undefined : <Button label="Go to store profile" variant="outline" size="sm" onPress={() => router.push("/vendor/store" as never)} />}
    />
  );
}
