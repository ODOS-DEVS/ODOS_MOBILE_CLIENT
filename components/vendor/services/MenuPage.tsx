import { Badge, Button, confirm, EmptyState, ErrorState, formatMoney, Icon, IconButton, Press, Txt } from "@/components/ui";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { ExtraSheet, PackageSheet } from "@/components/vendor/services/MenuSheets";
import { useListing, useListingMenu } from "@/components/vendor/services/useListing";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useVendorSession } from "@/hooks/useVendorSession";
import { removeMenuLine } from "@/services/vendorServicesService";
import type { ServiceAddon, ServicePackage } from "@/types/service";
import { problemText } from "@/utils/problemText";
import { formatDuration } from "@/utils/serviceDuration";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

type Editing = { kind: "package"; row: ServicePackage | null } | { kind: "extra"; row: ServiceAddon | null };

/** What a customer chooses from: the packages, and the things they can add on top. */
export function MenuPage({ serviceId }: { serviceId: string }) {
  const { accessToken } = useVendorSession();
  const { showSuccessToast, showErrorToast } = useToast();
  const listing = useListing(serviceId);
  const menu = useListingMenu(serviceId);
  // Counted, so each new line starts with an empty form.
  const [editing, setEditing] = useState<(Editing & { key: number }) | null>(null);
  const [open, setOpen] = useState(false);
  const status = listing.data?.status;
  const refresh = async () => {
    await Promise.all([menu.refresh(), listing.refresh()]);
  };
  const edit = (next: Editing) => {
    setEditing((now) => ({ ...next, key: (now?.key ?? 0) + 1 }));
    setOpen(true);
  };

  const remove = async (kind: "packages" | "addons", row: { id: string; name: string }) => {
    if (!accessToken || !(await confirm({ title: `Remove ${row.name}?`, message: "Customers can’t choose it any more. Bookings already made keep it.", confirmLabel: "Remove", destructive: true }))) return;
    try {
      await removeMenuLine(accessToken, serviceId, kind, row.id);
      showSuccessToast(kind === "packages" ? "Package removed." : "Extra removed.");
      await refresh();
    } catch (error) {
      showErrorToast(problemText(error, "We couldn’t remove that. Check your connection and try again."));
    }
  };

  const { packages = [], addons = [] } = menu.data ?? {};
  return (
    <SellerScreen title="Packages and extras" subtitle={listing.data?.title}>
      {!menu.data ? (
        menu.error ? <ErrorState error={menu.error} retrying={menu.isRefreshing} onRetry={() => void menu.refresh()} /> : <SellerSkeleton rows={4} />
      ) : (
        <SellerScroll onRefresh={() => void refresh()} isRefreshing={menu.isRefreshing} gap={36}>
          <SellerSection title="Packages" description="One for each thing you offer, with what it includes. Customers pick one when they book.">
            {packages.length ? (
              <View>
                {packages.map((row) => (
                  <MenuRow
                    key={row.id}
                    name={row.name}
                    price={row.price}
                    note={[formatDuration(row.durationMinutes), row.minQuantity > 1 ? `at least ${row.minQuantity}` : null].filter(Boolean).join(", ")}
                    lines={row.inclusions}
                    off={!row.isActive}
                    onEdit={() => edit({ kind: "package", row })}
                    onRemove={() => void remove("packages", row)}
                  />
                ))}
              </View>
            ) : (
              <EmptyState compact icon="tag" title="No packages yet" message="A braider might add “Knotless, medium” at GH₵250. A caterer, “Jollof and chicken” at GH₵45 a plate, 50 at least." />
            )}
            <Button variant="outline" icon="plus" label="Add a package" onPress={() => edit({ kind: "package", row: null })} style={styles.start} />
          </SellerSection>
          <SellerSection title="Extras" description="Things a customer can add on top, such as a treatment or travel beyond your area.">
            {addons.length ? (
              <View>
                {addons.map((row) => (
                  <MenuRow
                    key={row.id}
                    name={row.name}
                    price={row.price}
                    note={[row.durationMinutes ? `adds ${formatDuration(row.durationMinutes).toLowerCase()}` : null, row.maxQuantity > 1 ? `up to ${row.maxQuantity}` : null].filter(Boolean).join(", ")}
                    off={!row.isActive}
                    onEdit={() => edit({ kind: "extra", row })}
                    onRemove={() => void remove("addons", row)}
                  />
                ))}
              </View>
            ) : null}
            <Button variant="outline" icon="plus" label="Add an extra" onPress={() => edit({ kind: "extra", row: null })} style={styles.start} />
          </SellerSection>
        </SellerScroll>
      )}
      {editing?.kind === "package" ? (
        <PackageSheet key={editing.key} open={open} onClose={() => setOpen(false)} serviceId={serviceId} status={status} row={editing.row} count={packages.length} onSaved={() => void refresh()} />
      ) : null}
      {editing?.kind === "extra" ? (
        <ExtraSheet key={editing.key} open={open} onClose={() => setOpen(false)} serviceId={serviceId} status={status} row={editing.row} count={addons.length} onSaved={() => void refresh()} />
      ) : null}
    </SellerScreen>
  );
}

function MenuRow({ name, price, note, lines = [], off, onEdit, onRemove }: { name: string; price: number; note: string; lines?: string[]; off: boolean; onEdit: () => void; onRemove: () => void }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.row, { borderColor: colors.line }]}>
      <Press sink={0.99} onPress={onEdit} accessibilityLabel={[name, formatMoney(price), note, off ? "Not offered" : null].filter(Boolean).join(", ")} accessibilityHint="Opens it to change" style={styles.words}>
        <Txt variant="label">{name}</Txt>
        <Txt variant="subheading" tabular>
          {formatMoney(price)}
        </Txt>
        {note ? (
          <Txt variant="small" color="muted">
            {note}
          </Txt>
        ) : null}
        {lines.map((line) => (
          <View key={line} style={styles.line}>
            <Icon name="check" size={14} color={colors.success} />
            <Txt variant="small" style={styles.words}>
              {line}
            </Txt>
          </View>
        ))}
        {off ? <Badge label="Not offered" /> : null}
      </Press>
      <IconButton icon="pencil" iconSize={18} label={`Edit ${name}`} onPress={onEdit} />
      <IconButton icon="trash-2" iconSize={18} label={`Remove ${name}`} onPress={onRemove} />
    </View>
  );
}

const styles = StyleSheet.create({
  start: { alignSelf: "flex-start" },
  row: { flexDirection: "row", alignItems: "flex-start", borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12, paddingRight: 4, marginBottom: 10 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  line: { flexDirection: "row", alignItems: "center", gap: 6 },
});
