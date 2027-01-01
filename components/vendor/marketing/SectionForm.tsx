import { BottomBar, Button, Chip, ChipRow, EmptyState, ErrorState, Media, TextField, Txt } from "@/components/ui";
import { PickProductRow } from "@/components/vendor/catalogue/PickProductRow";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { SaveButton, SellerScreen, SellerSkeleton, useSellerBottom } from "@/components/vendor/SellerScreen";
import { radius } from "@/constants/theme";
import { useToast } from "@/context/ToastContext";
import { useCatalogue } from "@/hooks/useCatalogue";
import { useUnsavedGuard } from "@/hooks/useUnsavedGuard";
import { changeSection, setSectionCover, setSectionProducts } from "@/services/sellerMarketingService";
import { useResponsive } from "@/styles/responsive";
import type { StoreSection } from "@/types/vendor";
import { clearSellerAnswers } from "@/utils/sellerAnswers";
import type { PickedFile } from "@/utils/sellerFiles";
import { plural } from "@/utils/sellerFigures";
import { PRODUCT_STATUS } from "@/utils/sellerProducts";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

type Show = "all" | "in" | "active";

/** One row of the storefront: its name, its cover and the products in it. */
export function SectionForm({ section, chosen }: { section: StoreSection; chosen: string[] }) {
  const { horizontalPadding } = useResponsive();
  const bottom = useSellerBottom();
  const { showSuccessToast, showErrorToast } = useToast();
  const { session, products, complete, error, refresh } = useCatalogue();
  // The screen refetches when it is returned to. Editing starts from what was there first.
  const [start] = useState(() => ({ title: section.title, description: section.description, chosen }));
  const [title, setTitle] = useState(start.title);
  const [description, setDescription] = useState(start.description);
  const [picked, setPicked] = useState(() => new Set(start.chosen));
  const [cover, setCover] = useState(section.coverImageUrl);
  const [picking, setPicking] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [query, setQuery] = useState("");
  const [show, setShow] = useState<Show>("all");
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const productsChanged = picked.size !== start.chosen.length || start.chosen.some((id) => !picked.has(id));
  const wordsChanged = title.trim() !== start.title || description.trim() !== start.description;
  const dirty = productsChanged || wordsChanged;
  useUnsavedGuard(dirty && !done, "Your changes to this section haven’t been saved.");
  useEffect(() => {
    if (!done) return;
    if (router.canGoBack()) router.back();
    else router.replace("/vendor/sections" as never);
  }, [done]);

  const rows = useMemo(() => {
    const words = query.trim().toLowerCase();
    return products.filter(
      (product) =>
        (show === "all" || (show === "active" ? product.status === "active" : picked.has(product.id))) &&
        (!words || `${product.name} ${product.category}`.toLowerCase().includes(words)),
    );
  }, [picked, products, query, show]);
  const allShown = rows.length > 0 && rows.every((product) => picked.has(product.id));

  const toggle = (id: string) =>
    setPicked((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const toggleShown = () =>
    setPicked((now) => {
      const next = new Set(now);
      for (const product of rows) {
        if (allShown) next.delete(product.id);
        else next.add(product.id);
      }
      return next;
    });
  const uploadCover = async (photo?: PickedFile) => {
    if (!photo) return;
    setUploading(true);
    try {
      const saved = await setSectionCover(session.accessToken, section.id, photo);
      setCover(saved.coverImageUrl);
      clearSellerAnswers();
      showSuccessToast("Cover changed");
    } catch (failure) {
      showErrorToast(failure instanceof Error ? failure.message : "We couldn’t upload that photo. Try again.");
    } finally {
      setUploading(false);
    }
  };
  const save = async () => {
    setSaving(true);
    try {
      if (wordsChanged) await changeSection(session.accessToken, section.id, { title: title.trim(), description: description.trim() });
      if (productsChanged) await setSectionProducts(session.accessToken, section.id, [...picked]);
      clearSellerAnswers();
      showSuccessToast("Section saved");
      setDone(true);
    } catch (failure) {
      showErrorToast(failure instanceof Error ? failure.message : "We couldn’t save this section. Try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SellerScreen
      title={start.title}
      requires="products"
      footer={
        <BottomBar>
          <SaveButton label={`Save with ${plural(picked.size, "product")}`} saving={saving} disabled={!dirty || !title.trim()} onPress={() => void save()} />
        </BottomBar>
      }
    >
      <FlatList
        data={rows}
        keyExtractor={(product) => product.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingHorizontal: horizontalPadding, paddingBottom: bottom }}
        ListHeaderComponent={
          <View style={styles.head}>
            <View>
              <TextField label="Section name" value={title} onChangeText={setTitle} maxLength={80} errorMessage={title.trim() ? undefined : "Give the section a name."} />
              <TextField label="Description" hint="Optional" value={description} onChangeText={setDescription} maxLength={500} multiline numberOfLines={3} placeholder="What’s in this section?" />
              <View style={styles.cover}>
                <Media source={cover} name={title || section.title} style={styles.photo} />
                <Button label={cover ? "Change cover" : "Add a cover"} icon="camera" variant="outline" loading={uploading} onPress={() => setPicking(true)} />
              </View>
            </View>
            <Txt variant="subheading" accessibilityRole="header">
              Products
            </Txt>
            <SearchBox value={query} onChange={setQuery} label="Search your products" placeholder="Search your products" />
            <ChipRow inset={horizontalPadding} style={{ marginHorizontal: -horizontalPadding }}>
              <Chip label="All" selected={show === "all"} onPress={() => setShow("all")} />
              <Chip label="In this section" count={picked.size} selected={show === "in"} onPress={() => setShow("in")} />
              <Chip label="On sale" selected={show === "active"} onPress={() => setShow("active")} />
            </ChipRow>
            {rows.length ? <Button label={allShown ? "Clear these" : "Select all shown"} size="sm" variant="ghost" onPress={toggleShown} style={styles.all} /> : null}
          </View>
        }
        ListEmptyComponent={
          error ? (
            <ErrorState error={error} onRetry={() => void refresh()} />
          ) : !complete ? (
            <SellerSkeleton rows={3} />
          ) : (
            <EmptyState
              icon="package"
              title={!products.length ? "You have no products yet" : show === "in" && !query.trim() ? "Nothing in this section yet" : "No products match"}
              message={!products.length ? "Add a product first, then put it in this section." : "Choose from all your products."}
              action={
                !products.length
                  ? { label: "Add a product", onPress: () => router.push("/vendor/products/new" as never) }
                  : {
                      label: "Show all products",
                      onPress: () => {
                        setShow("all");
                        setQuery("");
                      },
                    }
              }
            />
          )
        }
        renderItem={({ item }) => (
          <PickProductRow product={item} picked={picked.has(item.id)} onToggle={() => toggle(item.id)} badge={item.status === "active" ? undefined : PRODUCT_STATUS[item.status]} />
        )}
      />
      <PhotoSourceSheet open={picking} onClose={() => setPicking(false)} title="Section cover" onPicked={(files) => void uploadCover(files[0])} />
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  head: { gap: 14, paddingTop: 8 },
  cover: { flexDirection: "row", alignItems: "center", gap: 14, marginBottom: 8 },
  photo: { width: 64, height: 64, borderRadius: radius.md },
  all: { alignSelf: "flex-start", marginLeft: -12 },
});
