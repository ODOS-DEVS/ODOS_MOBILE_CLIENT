import { Button, EmptyState, ErrorState, formatMoney, ListRow, RowSkeleton, Sheet, TextField } from "@/components/ui";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { fetchVoucherUses, giftVendorVoucher } from "@/services/vendorVoucherService";
import type { VendorVoucher } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function VoucherUsesSheet({ voucher, onClose }: { voucher: VendorVoucher | null; onClose: () => void }) {
  return (
    <Sheet open={voucher !== null} onClose={onClose} title={voucher ? `Uses of ${voucher.code}` : "Uses"}>
      {voucher ? <Uses voucherId={voucher.id} onClose={onClose} /> : <View />}
    </Sheet>
  );
}

function Uses({ voucherId, onClose }: { voucherId: string; onClose: () => void }) {
  const uses = useSellerQuery(`voucher-uses:${voucherId}`, (token) => fetchVoucherUses(token, voucherId));
  if (uses.error && !uses.data) return <ErrorState error={uses.error} onRetry={() => void uses.refresh()} />;
  if (!uses.data) return <RowSkeleton />;
  if (!uses.data.length) return <EmptyState icon="ticket" title="Not used yet" message="Each order that uses this voucher shows here." />;
  return (
    <View style={styles.menu}>
      {uses.data.map((use, index, list) => (
        <ListRow
          key={use.id}
          title={day(use.usedAt)}
          description={`${formatMoney(use.discount)} off`}
          value="Order"
          divider={index < list.length - 1}
          accessibilityLabel={`${formatMoney(use.discount)} off on ${day(use.usedAt)}. Open the order`}
          onPress={() => {
            onClose();
            router.push(`/vendor/orders/${use.orderId}` as never);
          }}
        />
      ))}
    </View>
  );
}

export function GiftVoucherSheet({ voucher, session, onClose }: { voucher: VendorVoucher | null; session: VendorSessionContext; onClose: () => void }) {
  return <Gift key={voucher?.id ?? "none"} voucher={voucher} session={session} onClose={onClose} />;
}

function Gift({ voucher, session, onClose }: { voucher: VendorVoucher | null; session: VendorSessionContext; onClose: () => void }) {
  const { showSuccessToast, showErrorToast } = useToast();
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const valid = /^\S+@\S+\.\S+$/.test(email.trim());
  const send = async () => {
    if (!voucher) return;
    setSending(true);
    try {
      await giftVendorVoucher(session, voucher.id, email, note);
      showSuccessToast(`${voucher.code} sent to ${email.trim().toLowerCase()}`);
      onClose();
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "We couldn’t send this voucher. Try again.");
    } finally {
      setSending(false);
    }
  };
  return (
    <Sheet
      open={voucher !== null}
      onClose={onClose}
      title="Gift this voucher"
      description={voucher ? `${voucher.code}, ${voucher.rewardText}. It goes to one shopper’s voucher wallet.` : undefined}
      footer={<Button label="Send voucher" variant="accent" size="lg" loading={sending} disabled={!valid} onPress={() => void send()} />}
    >
      <View>
        <TextField
          label="Shopper’s email"
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="them@example.com"
        />
        <TextField label="Note" hint="Optional" value={note} onChangeText={setNote} maxLength={255} placeholder="Thanks for being a regular" />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ menu: { marginHorizontal: -16, marginTop: -8 } });
