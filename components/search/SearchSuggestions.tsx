import { openResource } from "@/components/help/resources/ResourceRow";
import { CategoryTile } from "@/components/home/HomeCategories";
import { Shelf } from "@/components/home/HomeSection";
import { ProductShelf } from "@/components/home/ProductForms";
import { Button, Chip, ErrorState, formatPrice, Icon, Media, Press, RowSkeleton, SectionHeader, Txt, type IconName } from "@/components/ui";
import { cloth, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { searchHistory } from "@/hooks/deviceLists";
import { useCatalogProducts, type CatalogProductItem } from "@/hooks/useCatalog";
import { useStockedCategories } from "@/hooks/useStockedCategories";
import { SHORTEST_QUERY, useSearchSuggestions } from "@/hooks/useSearch";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

const askOdos = () => router.push({ pathname: "/(root)/screens/assistant", params: { screen: "search" } });

/** The title with what was typed in heavier letters, so the eye lands on the match. */
function Matched({ title, typed }: { title: string; typed: string }) {
  const words = typed.trim();
  const at = words ? title.toLowerCase().indexOf(words.toLowerCase()) : -1;
  if (at < 0) return <Txt numberOfLines={1}>{title}</Txt>;
  return (
    <Txt numberOfLines={1}>
      {title.slice(0, at)}
      <Txt weight="bold">{title.slice(at, at + words.length)}</Txt>
      {title.slice(at + words.length)}
    </Txt>
  );
}

function Row({
  title,
  typed = "",
  detail,
  icon,
  image,
  round = false,
  onPress,
}: {
  title: string;
  typed?: string;
  detail?: string;
  icon?: IconName;
  image?: React.ComponentProps<typeof Media>["source"];
  round?: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Press sink={0.99} onPress={onPress} accessibilityLabel={[title, detail].filter(Boolean).join(", ")} style={styles.row}>
      {icon ? (
        <View style={[styles.photo, styles.icon, { backgroundColor: colors.surfaceMuted }]}>
          <Icon name={icon} size={20} color={colors.foreground} />
        </View>
      ) : (
        <Media source={image} name={initialsFrom(title)} width={52} style={[styles.photo, round ? styles.round : null]} />
      )}
      <View style={styles.words}>
        <Matched title={title} typed={typed} />
        {detail ? (
          <Txt variant="small" color="muted" numberOfLines={1}>
            {detail}
          </Txt>
        ) : null}
      </View>
      <Icon name="arrow-up-right" size={18} color={colors.muted} />
    </Press>
  );
}

const Heading = ({ children }: { children: string }) => (
  <Txt variant="small" color="muted" weight="semibold" accessibilityRole="header" style={styles.heading}>
    {children}
  </Txt>
);

/** Someone who cannot name the thing can still describe it. */
function AskOdos() {
  const { fill, ink } = cloth.sky;
  return (
    <Press sink={0.98} onPress={askOdos} accessibilityLabel="Ask ODOS" accessibilityHint="Opens the assistant" style={[styles.ask, { backgroundColor: fill }]}>
      <View style={styles.words}>
        <Txt variant="heading" accessibilityRole="none" style={{ color: ink }}>
          Can’t name it?
        </Txt>
        <Txt variant="label" weight="medium" style={{ color: ink }}>
          Describe it and ODOS will help you find it.
        </Txt>
      </View>
      <View style={[styles.go, { backgroundColor: ink }]}>
        <Icon name="sparkles" size={22} color={fill} />
      </View>
    </Press>
  );
}

/** Before anything is typed: this phone's last searches, then what people are buying and where to look. */
export function SearchStart({ inset, onSearch }: { inset: number; onSearch: (words: string) => void }) {
  const recent = searchHistory.useItems();
  const { categories } = useStockedCategories();
  const popular = useCatalogProducts({ placement: "popular", limit: 10 });
  const side = { paddingHorizontal: inset };
  return (
    <View style={styles.start}>
      {recent.length ? (
        <View style={side}>
          <SectionHeader title="Recent" actionLabel="Clear" onAction={searchHistory.clear} style={styles.tight} />
          <View style={styles.chips}>
            {recent.map((words) => (
              <Chip key={words} icon="history" label={words} onPress={() => onSearch(words)} />
            ))}
          </View>
        </View>
      ) : null}
      {popular.products.length ? (
        <View>
          <View style={side}>
            <SectionHeader title="People are buying" onAction={() => router.push("/(root)/screens/popular")} />
          </View>
          <ProductShelf products={popular.products} inset={inset} sourceScreen="search_popular" size={140} />
        </View>
      ) : null}
      {categories.length ? (
        <View>
          <View style={side}>
            <SectionHeader title="Look in an aisle" onAction={() => router.navigate("/(root)/(tabs)/category")} />
          </View>
          <Shelf inset={inset} gap={10}>
            {categories.slice(0, 12).map((category, index) => (
              <CategoryTile key={category.id} category={category} index={index} />
            ))}
          </Shelf>
        </View>
      ) : null}
      <View style={[side, styles.help]}>
        <AskOdos />
        <Button label="Saved searches and price alerts" icon="bell" variant="outline" full onPress={() => router.push("/(root)/screens/saved-searches")} />
      </View>
    </View>
  );
}

function ProductPick({ product, onPress }: { product: CatalogProductItem; onPress: () => void }) {
  const price = typeof product.price === "number" ? formatPrice(product.price) : undefined;
  return (
    <Press onPress={onPress} accessibilityLabel={[product.title, price].filter(Boolean).join(", ")} accessibilityHint="Opens the product" style={styles.pick}>
      <Media source={product.image} name={product.title} width={PICK} style={styles.pickPhoto} />
      {price ? (
        <Txt variant="label" weight="extrabold" tabular style={styles.pickPrice}>
          {price}
        </Txt>
      ) : null}
      <Txt variant="small" numberOfLines={2}>
        {product.title}
      </Txt>
    </Press>
  );
}

/** While someone types: everything on ODOS the words could mean, each going straight there. */
export function SearchSuggestions({ typed, inset, onSearch }: { typed: string; inset: number; onSearch: (words: string) => void }) {
  const found = useSearchSuggestions(typed);
  const { products, services, stores, categories, guides, didYouMean, query, isWaiting, problem, refresh } = found;
  if (typed.trim().length < SHORTEST_QUERY) return null;
  const any = products.length + services.length + stores.length + categories.length + guides.length > 0;
  const side = { paddingHorizontal: inset };

  // Rows from the last word stay while the next one loads, so the list does not blink at each letter.
  if (problem && !any) return <ErrorState error={problem} compact onRetry={() => void refresh()} />;
  if (isWaiting && !any) {
    return (
      <View accessibilityLabel="Searching" style={side}>
        <RowSkeleton />
        <RowSkeleton />
        <RowSkeleton />
      </View>
    );
  }

  /** The words are remembered once they led somewhere. */
  const then = (go: () => void) => () => {
    searchHistory.add(typed);
    go();
  };

  return (
    <View style={styles.found}>
      {didYouMean ? (
        <View style={side}>
          <Row icon="spell-check" title={didYouMean} detail="Did you mean this?" onPress={() => onSearch(didYouMean)} />
        </View>
      ) : null}
      {products.length ? (
        <Shelf inset={inset} gap={12}>
          {products.map((item) => (
            <ProductPick
              key={item.id}
              product={item}
              onPress={then(() =>
                openProductDetail(item, { sourceScreen: "search_suggestions", storeId: item.storeId, searchQuery: query, eventType: "search_result_click" }),
              )}
            />
          ))}
        </Shelf>
      ) : null}
      {any ? (
        <View style={side}>
          <Button label={`See everything for “${typed.trim()}”`} icon="search" full onPress={() => onSearch(typed)} />
        </View>
      ) : null}
      {categories.length ? (
        <View style={side}>
          <Heading>Aisles</Heading>
          {categories.map((item) => (
            <Row key={item.id} image={item.imageUrl} typed={typed} title={item.title} onPress={then(() => openCategory(item))} />
          ))}
        </View>
      ) : null}
      {stores.length ? (
        <View style={side}>
          <Heading>Stores</Heading>
          {stores.map((item) => (
            <Row
              key={item.id}
              round
              image={item.imageUrl}
              typed={typed}
              title={item.title}
              detail={item.detail}
              onPress={then(() => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: item.id, title: item.title } }))}
            />
          ))}
        </View>
      ) : null}
      {services.length ? (
        <View style={side}>
          <Heading>Services</Heading>
          {services.map((item) => (
            <Row
              key={item.id}
              image={item.imageUrl}
              typed={typed}
              title={item.title}
              detail={item.detail}
              onPress={then(() => router.push({ pathname: "/(root)/screens/services/[serviceId]", params: { serviceId: item.id } }))}
            />
          ))}
        </View>
      ) : null}
      {guides.length ? (
        <View style={side}>
          <Heading>Guides and videos</Heading>
          {guides.map((item) => (
            <Row key={item.id} icon="book-open" typed={typed} title={item.title} onPress={then(() => openResource(item.slug))} />
          ))}
        </View>
      ) : null}
      {any ? null : (
        <View style={[side, styles.none]}>
          <Txt variant="title">Nothing for “{typed.trim()}”</Txt>
          <Txt color="muted">Check the spelling, or try a broader word.</Txt>
          <AskOdos />
        </View>
      )}
    </View>
  );
}

const PICK = 116;

const styles = StyleSheet.create({
  start: { gap: 36, paddingTop: 12 },
  tight: { marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  help: { gap: 12 },
  ask: { flexDirection: "row", alignItems: "center", gap: 14, borderRadius: radius.xl, borderCurve: "continuous", padding: 20 },
  go: { width: 48, height: 48, borderRadius: 24, alignItems: "center", justifyContent: "center" },
  found: { gap: 22, paddingTop: 6 },
  heading: { marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 66 },
  photo: { width: 52, height: 52, borderRadius: radius.md, borderCurve: "continuous" },
  round: { borderRadius: 26 },
  icon: { alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 2 },
  pick: { width: PICK },
  pickPhoto: { width: PICK, height: PICK, borderRadius: radius.lg, borderCurve: "continuous" },
  pickPrice: { marginTop: 8 },
  none: { gap: 10, paddingTop: 12 },
});
