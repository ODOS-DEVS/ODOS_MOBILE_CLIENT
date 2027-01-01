import { BottomBar, Button, confirm, EmptyState, ErrorState, formatMoney, formatPrice, ListRow, Sheet, Skeleton, Txt } from "@/components/ui";
import { GiftVoucherSheet, VoucherUsesSheet } from "@/components/vendor/marketing/VoucherSheets";
import { VoucherTicket } from "@/components/vendor/marketing/VoucherTicket";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { archiveVendorVoucher, fetchVendorVouchers, updateVendorVoucher } from "@/services/vendorVoucherService";
import type { VendorVoucher } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { voucherAsInput, voucherState } from "@/utils/voucherForm";
import { rewriteMoneyText } from "@/utils/moneyText";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const add = () => router.push({ pathname: "/vendor/vouchers", params: { new: "1" } } as never);
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export function VoucherList({ session }: { session: VendorSessionContext }) {
  const { showSuccessToast, showErrorToast } = useToast();
  const vouchers = useSellerQuery("vouchers", () => fetchVendorVouchers(session));
  const [more, setMore] = useState<VendorVoucher | null>(null);
  const [uses, setUses] = useState<VendorVoucher | null>(null);
  const [gift, setGift] = useState<VendorVoucher | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const run = async (voucher: VendorVoucher, job: () => Promise<void>) => {
    setBusyId(voucher.id);
    try {
      await job();
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "That didn’t save. Try again.");
      // It may have been saved with the answer lost, or changed on another phone.
      void vouchers.refresh();
    } finally {
      setBusyId(null);
    }
  };
  const toggle = async (voucher: VendorVoucher) => {
    await run(voucher, async () => {
      const saved = await updateVendorVoucher(session, voucher.id, voucherAsInput(voucher, !voucher.isActive));
      vouchers.setData((list) => list?.map((entry) => (entry.id === saved.id ? saved : entry)));
      showSuccessToast(saved.isActive ? `${saved.code} is on again` : `${saved.code} is paused`);
    });
    setMore(null);
  };
  const archive = async (voucher: VendorVoucher) => {
    setMore(null);
    const sure = await confirm({
      title: `Archive ${voucher.code}?`,
      message: "Shoppers can’t use it any more, and it leaves this list. Orders that already used it stay as they are.",
      confirmLabel: "Archive",
      destructive: true,
    });
    if (!sure) return;
    await run(voucher, async () => {
      await archiveVendorVoucher(session, voucher.id);
      vouchers.setData((list) => list?.filter((entry) => entry.id !== voucher.id));
      showSuccessToast("Voucher archived");
    });
  };

  // One that ODOS hasn't passed, or that has run out, can't be switched on or off.
  const canChange = more !== null && !["pending", "rejected"].includes(more.approvalStatus ?? "") && !["Ended", "All used"].includes(voucherState(more).label);

  return (
    <SellerScreen
      title="Vouchers"
      requires="products"
      footer={
        vouchers.data?.length ? (
          <BottomBar>
            <Button label="New voucher" icon="plus" variant="accent" size="lg" onPress={add} style={styles.fill} />
          </BottomBar>
        ) : null
      }
    >
      {vouchers.error && !vouchers.data ? (
        <ErrorState error={vouchers.error} onRetry={() => void vouchers.refresh()} />
      ) : (
        <SellerScroll onRefresh={() => void vouchers.refresh()} isRefreshing={vouchers.isRefreshing} gap={14}>
          {!vouchers.data ? (
            <>
              <Skeleton height={116} round={radius.lg} />
              <Skeleton height={116} round={radius.lg} />
            </>
          ) : vouchers.data.length === 0 ? (
            <EmptyState
              icon="ticket"
              title="No vouchers yet"
              message="Make a code for money off. ODOS checks it, then it goes live."
              action={{ label: "Make your first voucher", variant: "accent", onPress: add }}
            />
          ) : (
            vouchers.data.map((voucher) => <Ticket key={voucher.id} voucher={voucher} onPress={() => setMore(voucher)} />)
          )}
        </SellerScroll>
      )}
      <Sheet open={more !== null} onClose={() => setMore(null)} title={more?.code ?? "Voucher"}>
        {more ? (
          <View style={styles.menu}>
            {canChange && more.availability === "assigned" && more.isActive ? (
              <ListRow
                icon="gift"
                title="Gift it to a shopper"
                divider
                onPress={() => {
                  setGift(more);
                  setMore(null);
                }}
              />
            ) : null}
            {canChange ? (
              <ListRow icon={more.isActive ? "circle-pause" : "circle-play"} title={more.isActive ? "Pause it" : "Turn it on again"} divider disabled={busyId === more.id} onPress={() => void toggle(more)} />
            ) : null}
            <ListRow
              icon="pencil"
              title="Edit"
              divider
              onPress={() => {
                setMore(null);
                router.push({ pathname: "/vendor/vouchers", params: { edit: more.id } } as never);
              }}
            />
            {more.redemptionCount > 0 ? (
              <ListRow
                icon="receipt"
                title="See where it was used"
                divider
                onPress={() => {
                  setUses(more);
                  setMore(null);
                }}
              />
            ) : null}
            <ListRow icon="archive" title="Archive" destructive onPress={() => void archive(more)} />
          </View>
        ) : (
          <View />
        )}
      </Sheet>
      <VoucherUsesSheet voucher={uses} onClose={() => setUses(null)} />
      <GiftVoucherSheet voucher={gift} session={session} onClose={() => setGift(null)} />
    </SellerScreen>
  );
}

function Ticket({ voucher, onPress }: { voucher: VendorVoucher; onPress: () => void }) {
  const state = voucherState(voucher);
  const over = state.label === "Ended" || state.label === "All used";
  const spent = over || !voucher.isActive || voucher.approvalStatus === "rejected";
  const used = `Used ${voucher.redemptionCount}${voucher.usageLimit ? ` of ${voucher.usageLimit}` : ""} ${voucher.redemptionCount === 1 && !voucher.usageLimit ? "time" : "times"}`;
  return (
    <View style={styles.entry}>
      <VoucherTicket
        spent={spent}
        reward={rewriteMoneyText(voucher.rewardText).replace(/\bOFF$/, "off")}
        title={voucher.title}
        code={voucher.code}
        state={state}
        facts={[
          used,
          voucher.minSubtotal > 0 ? `orders from ${formatPrice(voucher.minSubtotal)}` : null,
          voucher.maxDiscount ? `up to ${formatPrice(voucher.maxDiscount)} off` : null,
          voucher.totalDiscountAmount > 0 ? `${formatMoney(voucher.totalDiscountAmount)} given` : null,
          voucher.endsAt ? `${over ? "ended" : "ends"} ${day(voucher.endsAt)}` : null,
        ]
          .filter(Boolean)
          .join(", ")}
        onPress={onPress}
      />
      {voucher.approvalStatus === "rejected" && voucher.reviewNotes ? <Txt variant="small" color="danger">{`ODOS said: ${voucher.reviewNotes}`}</Txt> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  menu: { marginHorizontal: -16, marginTop: -8 },
  entry: { gap: 8 },
  fill: { flex: 1 },
});
