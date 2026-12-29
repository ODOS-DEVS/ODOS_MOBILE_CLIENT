import { EmptyState, ErrorState } from "@/components/ui";
import { VoucherForm } from "@/components/vendor/marketing/VoucherForm";
import { VoucherList } from "@/components/vendor/marketing/VoucherList";
import { SellerScreen, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { fetchVendorVouchers } from "@/services/vendorVoucherService";
import type { VendorSessionContext } from "@/types/vendor";
import { useLocalSearchParams } from "expo-router";
import React from "react";

/** The list, or the form for `?new=1` and `?edit=<id>`, so Back works as it does anywhere else. */
export default function VendorVouchersScreen() {
  const params = useLocalSearchParams<{ new?: string; edit?: string }>();
  const { session } = useVendorSession();
  if (params.edit) return <EditVoucher session={session} id={params.edit} />;
  if (params.new) return <VoucherForm session={session} />;
  return <VoucherList session={session} />;
}

function EditVoucher({ session, id }: { session: VendorSessionContext; id: string }) {
  const vouchers = useSellerQuery("vouchers", () => fetchVendorVouchers(session));
  const voucher = vouchers.data?.find((entry) => entry.id === id);
  if (voucher) return <VoucherForm key={id} session={session} voucher={voucher} />;
  return (
    <SellerScreen title="Edit voucher" requires="products">
      {vouchers.error ? (
        <ErrorState error={vouchers.error} onRetry={() => void vouchers.refresh()} />
      ) : vouchers.data ? (
        <EmptyState icon="ticket" title="This voucher is gone" message="It may have been archived." />
      ) : (
        <SellerSkeleton />
      )}
    </SellerScreen>
  );
}
