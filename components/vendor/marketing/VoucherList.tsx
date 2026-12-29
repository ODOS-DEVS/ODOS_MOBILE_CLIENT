import { Badge, Button, CardSkeleton, confirm, EmptyState, ErrorState, formatMoney, IconButton, ListRow, Sheet, Txt } from "@/components/ui";
import { GiftVoucherSheet, VoucherUsesSheet } from "@/components/vendor/marketing/VoucherSheets";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { archiveVendorVoucher, fetchVendorVouchers, updateVendorVoucher } from "@/services/vendorVoucherService";
import type { VendorVoucher } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { voucherAsInput, voucherState } from "@/utils/voucherForm";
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
    } finally {
      setBusyId(null);
    }
  };
  const toggle = (voucher: VendorVoucher) =>
    run(voucher, async () => {
      const saved = await updateVendorVoucher(session, voucher.id, voucherAsInput(voucher, !voucher.isActive));
      vouchers.setData((list) => list?.map((entry) => (entry.id === saved.id ? saved : entry)));
      showSuccessToast(saved.isActive ? `${saved.code} is on again` : `${saved.code} is paused`);
    });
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

  return (
    <SellerScreen title="Vouchers" requires="products" actions={<IconButton icon="plus" label="New voucher" onPress={add} />}>
      {vouchers.error && !vouchers.data ? (
        <ErrorState error={vouchers.error} onRetry={() => void vouchers.refresh()} />
      ) : (
        <SellerScroll onRefresh={() => void vouchers.refresh()} isRefreshing={vouchers.isRefreshing} gap={14}>
          {!vouchers.data ? (
            <>
              <CardSkeleton />
              <CardSkeleton />
            </>
          ) : vouchers.data.length === 0 ? (
            <EmptyState
              icon="ticket"
              title="No vouchers yet"
              message="Give shoppers a code for money off. ODOS reviews each voucher before it goes live."
              action={{ label: "Create a voucher", onPress: add }}
            />
          ) : (
            vouchers.data.map((voucher) => (
              <VoucherCard
                key={voucher.id}
                voucher={voucher}
                busy={busyId === voucher.id}
                onMore={() => setMore(voucher)}
                onToggle={() => void toggle(voucher)}
                onGift={() => setGift(voucher)}
              />
            ))
          )}
        </SellerScroll>
      )}
      <Sheet open={more !== null} onClose={() => setMore(null)} title={more?.code ?? "Voucher"}>
        {more ? (
          <View style={styles.menu}>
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

function VoucherCard({ voucher, busy, onMore, onToggle, onGift }: { voucher: VendorVoucher; busy: boolean; onMore: () => void; onToggle: () => void; onGift: () => void }) {
  const { colors } = useTheme();
  const state = voucherState(voucher);
  const reviewed = voucher.approvalStatus !== "pending" && voucher.approvalStatus !== "rejected";
  const over = state.label === "Ended" || state.label === "All used";
  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.line }]}>
      <View style={styles.head}>
        <View style={styles.fill}>
          <Txt variant="heading">{voucher.rewardText}</Txt>
          <Txt color="muted" numberOfLines={2}>
            {voucher.title}
          </Txt>
        </View>
        <IconButton icon="ellipsis-vertical" label={`More for ${voucher.code}`} onPress={onMore} />
      </View>
      <View style={styles.facts}>
        <Badge label={state.label} tone={state.tone} />
        <Txt variant="label" weight="semibold" selectable>
          {voucher.code}
        </Txt>
      </View>
      {voucher.approvalStatus === "rejected" && voucher.reviewNotes ? (
        <Txt variant="small" color="danger">{`ODOS said: ${voucher.reviewNotes}`}</Txt>
      ) : null}
      {/* The perforation of a paper voucher: what it is above, how it is doing below. */}
      <View style={[styles.tear, { borderColor: colors.line }]} />
      <Txt variant="small" color="muted" tabular>
        {[
          `Used ${voucher.redemptionCount}${voucher.usageLimit ? ` of ${voucher.usageLimit}` : ""} ${voucher.redemptionCount === 1 && !voucher.usageLimit ? "time" : "times"}`,
          voucher.totalDiscountAmount > 0 ? `${formatMoney(voucher.totalDiscountAmount)} given` : null,
          voucher.endsAt ? `${over ? "ended" : "ends"} ${day(voucher.endsAt)}` : null,
        ]
          .filter(Boolean)
          .join(", ")}
      </Txt>
      {reviewed && !over ? (
        <View style={styles.actions}>
          {voucher.availability === "assigned" && voucher.isActive ? <Button label="Gift it" size="sm" onPress={onGift} /> : null}
          <Button label={voucher.isActive ? "Pause" : "Resume"} size="sm" variant="outline" loading={busy} onPress={onToggle} accessibilityLabel={`${voucher.isActive ? "Pause" : "Resume"} ${voucher.code}`} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, gap: 2 },
  card: { borderWidth: 1, borderRadius: radius.lg, padding: 16, gap: 10 },
  head: { flexDirection: "row", gap: 8, marginRight: -8, marginTop: -4 },
  facts: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 10 },
  tear: { borderTopWidth: 1, borderStyle: "dashed", marginHorizontal: -16, marginVertical: 4 },
  actions: { flexDirection: "row", gap: 10 },
  menu: { marginHorizontal: -16, marginTop: -8 },
});
