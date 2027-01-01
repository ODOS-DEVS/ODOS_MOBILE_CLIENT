import { confirm, ListRow, Sheet } from "@/components/ui";
import type { QuickEdit } from "@/components/vendor/catalogue/QuickEditSheet";
import { useToast } from "@/context/ToastContext";
import { useStoreStore } from "@/stores/storeStore";
import type { VendorProduct } from "@/types/store";
import type { VendorSessionContext } from "@/types/vendor";
import { canDeleteVendorProduct, canHideVendorProduct, canUnhideVendorProduct } from "@/utils/vendorProductCatalog";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** What can be done to one product without opening its form. */
export function ProductActions({
  product,
  session,
  onClose,
  onEdit,
}: {
  product: VendorProduct | null;
  session: VendorSessionContext;
  onClose: () => void;
  onEdit: (edit: QuickEdit) => void;
}) {
  const { showSuccessToast, showErrorToast } = useToast();
  const setProductStatus = useStoreStore((state) => state.setProductStatus);
  const deleteProduct = useStoreStore((state) => state.deleteProduct);
  // The sheet keeps its rows while it slides away.
  const [last, setLast] = useState(product);
  if (product && product !== last) setLast(product);
  const shown = product ?? last;
  if (!shown) return null;

  const go = (href: object | string) => {
    onClose();
    router.push(href as never);
  };
  const run = async (job: () => Promise<unknown>, done: string) => {
    onClose();
    try {
      await job();
      showSuccessToast(done);
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "That didn’t save. Try again.");
    }
  };
  const remove = async () => {
    onClose();
    const sure = await confirm({
      title: "Delete this product?",
      message: `${shown.name} leaves your shop for good. To take it off sale for a while, hide it instead.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (sure) await run(() => deleteProduct(session, shown.id), "Product deleted");
  };

  return (
    <Sheet open={product !== null} onClose={onClose} title={shown.name}>
      <View style={styles.menu}>
        <ListRow icon="pencil" title="Edit" onPress={() => go({ pathname: "/vendor/products/new", params: { productId: shown.id } })} />
        <ListRow
          icon="tag"
          title="Change price or stock"
          onPress={() => {
            onClose();
            onEdit({ product: shown, field: "price" });
          }}
        />
        <ListRow
          icon="copy"
          title="Make a copy"
          description="Starts a new product from this one."
          onPress={() => go({ pathname: "/vendor/products/new", params: { duplicateFrom: shown.id } })}
        />
        {shown.status === "active" ? <ListRow icon="eye" title="See it as a shopper" onPress={() => go(`/screens/${shown.id}`)} /> : null}
        {canUnhideVendorProduct(shown) ? (
          <ListRow icon="eye" title="Put it back on sale" onPress={() => void run(() => setProductStatus(session, shown.id, "active"), "Back on sale")} />
        ) : canHideVendorProduct(shown) ? (
          <ListRow
            icon="eye-off"
            title="Hide from shoppers"
            onPress={() => void run(() => setProductStatus(session, shown.id, "hidden"), "Hidden from shoppers")}
          />
        ) : null}
        {canDeleteVendorProduct(shown) ? <ListRow icon="trash" title="Delete" destructive onPress={() => void remove()} /> : null}
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({ menu: { marginHorizontal: -16, marginTop: -8 } });
