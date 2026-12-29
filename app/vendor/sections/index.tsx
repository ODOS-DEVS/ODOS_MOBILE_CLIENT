import { Badge, Button, Chip, confirm, EmptyState, ErrorState, IconButton, ListRow, Media, Press, RowSkeleton, Sheet, TextField, Txt } from "@/components/ui";
import { SellerScreen, SellerScroll } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { useVendorSession } from "@/hooks/useVendorSession";
import { addSection, changeSection, getSectionIdeas, getSections, orderSections, removeSection } from "@/services/sellerMarketingService";
import { useStoreStore } from "@/stores/storeStore";
import type { StoreSection } from "@/types/vendor";
import { plural } from "@/utils/sellerFigures";
import { router } from "expo-router";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { LinearTransition, useReducedMotion } from "react-native-reanimated";

export default function VendorSectionsScreen() {
  const { colors } = useTheme();
  const calm = useReducedMotion();
  const { session } = useVendorSession();
  const storeId = useStoreStore((state) => state.storeProfile?.id);
  const { showSuccessToast, showErrorToast } = useToast();
  const sections = useSellerQuery("sections", getSections);
  const ideas = useSellerQuery("section-ideas", getSectionIdeas);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [more, setMore] = useState<StoreSection | null>(null);
  const [busy, setBusy] = useState(false);
  const rows = sections.data;

  const run = async (job: () => Promise<void>) => {
    setBusy(true);
    try {
      await job();
    } catch (error) {
      showErrorToast(error instanceof Error ? error.message : "That didn’t save. Try again.");
      void sections.refresh();
    } finally {
      setBusy(false);
    }
  };
  const add = (name: string) =>
    run(async () => {
      const made = await addSection(session.accessToken, name.trim());
      sections.setData((now) => [...(now ?? []), made]);
      setAdding(false);
      setTitle("");
      router.push(`/vendor/sections/${made.id}` as never);
    });
  const move = (section: StoreSection, by: -1 | 1) =>
    run(async () => {
      const next = [...(rows ?? [])];
      const from = next.findIndex((entry) => entry.id === section.id);
      if (from < 0 || !next[from + by]) return;
      [next[from], next[from + by]] = [next[from + by], next[from]];
      sections.setData(() => next);
      await orderSections(session.accessToken, next.map((entry) => entry.id));
    });
  const show = (section: StoreSection) =>
    run(async () => {
      const saved = await changeSection(session.accessToken, section.id, { isActive: !section.isActive });
      sections.setData((now) => now?.map((entry) => (entry.id === saved.id ? saved : entry)));
      setMore(null);
      showSuccessToast(saved.isActive ? "Shoppers can see it again" : "Hidden from your store page");
    });
  const remove = async (section: StoreSection) => {
    setMore(null);
    const sure = await confirm({
      title: `Delete ${section.title}?`,
      message: "The section disappears from your storefront. The products in it stay in your catalogue.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!sure) return;
    await run(async () => {
      await removeSection(session.accessToken, section.id);
      sections.setData((now) => now?.filter((entry) => entry.id !== section.id));
      showSuccessToast("Section deleted");
    });
  };

  const taken = new Set((rows ?? []).map((entry) => entry.title.toLowerCase()));
  const offers = (ideas.data ?? []).filter((idea) => !taken.has(idea.toLowerCase())).slice(0, 8);
  const at = more ? (rows ?? []).findIndex((entry) => entry.id === more.id) : -1;

  return (
    <SellerScreen title="Storefront" requires="products" actions={<IconButton icon="plus" label="New section" onPress={() => setAdding(true)} />}>
      {sections.error && !rows ? (
        <ErrorState error={sections.error} onRetry={() => void sections.refresh()} />
      ) : (
        <SellerScroll onRefresh={() => void sections.refresh()} isRefreshing={sections.isRefreshing} gap={24}>
          {!rows ? (
            <View>
              <RowSkeleton />
              <RowSkeleton />
              <RowSkeleton />
            </View>
          ) : rows.length ? (
            <>
              <Txt color="muted">Group your products into rows shoppers scroll through on your store page. They show in this order.</Txt>
              <View>
                {rows.map((section) => (
                  <Animated.View key={section.id} layout={calm ? undefined : LinearTransition.duration(220)} style={[styles.row, { borderBottomColor: colors.line }]}>
                    <Press onPress={() => router.push(`/vendor/sections/${section.id}` as never)} sink={0.99} accessibilityLabel={`${section.title}, ${plural(section.productCount, "product")}${section.isActive ? "" : ", hidden"}. Edit`} style={styles.main}>
                      <Media source={section.coverImageUrl} name={section.title} style={styles.cover} />
                      <View style={styles.words}>
                        <Txt weight="medium" numberOfLines={2}>
                          {section.title}
                        </Txt>
                        <Txt variant="small" color={section.productCount ? "muted" : "warning"}>
                          {section.productCount ? plural(section.productCount, "product") : "Empty, so shoppers don’t see it"}
                        </Txt>
                        {section.isActive ? null : (
                          <View style={styles.badge}>
                            <Badge label="Hidden" />
                          </View>
                        )}
                      </View>
                    </Press>
                    <IconButton icon="ellipsis-vertical" label={`More for ${section.title}`} onPress={() => setMore(section)} />
                  </Animated.View>
                ))}
              </View>
              {storeId ? <Button label="See your store page" icon="store" variant="outline" onPress={() => router.push(`/screens/stores/${storeId}` as never)} /> : null}
            </>
          ) : (
            <EmptyState
              icon="layout-grid"
              title="No sections yet"
              message="Without sections your storefront shows one long product list. Add a few to group what you sell."
              action={{ label: "Add a section", onPress: () => setAdding(true) }}
            />
          )}
          {rows && rows.length < 4 && offers.length ? (
            <SellerSection title="Ideas" description="Names that fit what you sell. Tap one to add it.">
              <View style={styles.ideas}>
                {offers.map((idea) => (
                  <Chip key={idea} label={idea} icon="plus" disabled={busy} onPress={() => void add(idea)} />
                ))}
              </View>
            </SellerSection>
          ) : null}
        </SellerScroll>
      )}

      <Sheet
        open={adding}
        onClose={() => setAdding(false)}
        title="New section"
        footer={<Button label="Add and choose products" variant="accent" size="lg" loading={busy} disabled={!title.trim()} onPress={() => void add(title)} />}
      >
        <TextField label="Section name" value={title} onChangeText={setTitle} maxLength={80} placeholder="New arrivals" autoFocus returnKeyType="done" />
      </Sheet>
      <Sheet open={more !== null} onClose={() => setMore(null)} title={more?.title ?? "Section"}>
        {more ? (
          <View style={styles.menu}>
            <ListRow icon="arrow-up" title="Move up" divider disabled={busy || at <= 0} onPress={() => void move(more, -1)} />
            <ListRow icon="arrow-down" title="Move down" divider disabled={busy || at === (rows?.length ?? 0) - 1} onPress={() => void move(more, 1)} />
            <ListRow icon={more.isActive ? "eye-off" : "eye"} title={more.isActive ? "Hide from shoppers" : "Show to shoppers"} divider disabled={busy} onPress={() => void show(more)} />
            <ListRow icon="trash-2" title="Delete" destructive disabled={busy} onPress={() => void remove(more)} />
          </View>
        ) : (
          <View />
        )}
      </Sheet>
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", borderBottomWidth: 1, paddingVertical: 12 },
  main: { flex: 1, flexDirection: "row", alignItems: "center", gap: 14, minHeight: 56 },
  cover: { width: 56, height: 56, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0, gap: 2 },
  badge: { flexDirection: "row", marginTop: 2 },
  ideas: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  menu: { marginHorizontal: -16, marginTop: -8 },
});
