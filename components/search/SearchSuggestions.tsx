import { openResource } from "@/components/help/resources/ResourceRow";
import { CategoryTile } from "@/components/home/HomeCategories";
import { Shelf } from "@/components/home/HomeSection";
import { ProductShelf } from "@/components/home/ProductForms";
import { Button, Chip, ErrorState, formatPrice, Icon, ListRow, Media, Press, RowGroup, RowSkeleton, SectionHeader, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { searchHistory } from "@/hooks/deviceLists";
import { useCatalogProducts, type CatalogProductItem } from "@/hooks/useCatalog";
import { useStockedCategories } from "@/hooks/useStockedCategories";
import { SHORTEST_QUERY, useSearchSuggestions, type Found } from "@/hooks/useSearch";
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

/** One thing the words found, with its picture. */
export function FoundRow({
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
        <Media source={image} name={initialsFrom(title)} width={PHOTO} style={[styles.photo, round ? styles.round : null]} />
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

export const openFoundShop = ({ id, title }: Found) => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id, title } });
export const openFoundService = ({ id }: Found) => router.push({ pathname: "/(root)/screens/services/[serviceId]", params: { serviceId: id } });

/** Someone who cannot name the thing can still describe it. */
const AskRow = ({ divider }: { divider?: boolean }) => (
  <ListRow icon="sparkles" title="Can’t name it? Ask ODOS" description="Describe it and we will help you find it." onPress={askOdos} divider={divider} />
);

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
            <SectionHeader title="Popular now" onAction={() => router.push("/(root)/screens/popular")} />
          </View>
          <ProductShelf products={popular.products} inset={inset} sourceScreen="search_popular" size={140} />
        </View>
      ) : null}
      {categories.length ? (
        <View>
          <View style={side}>
            <SectionHeader title="Categories" onAction={() => router.navigate("/(root)/(tabs)/category")} />
          </View>
          <Shelf inset={inset} gap={10}>
            {categories.slice(0, 12).map((category) => (
              <CategoryTile key={category.id} category={category} />
            ))}
          </Shelf>
        </View>
      ) : null}
      <View style={side}>
        <RowGroup>
          <AskRow divider />
          <ListRow icon="bell" title="Saved searches and price alerts" onPress={() => router.push("/(root)/screens/saved-searches")} />
        </RowGroup>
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
        <Txt variant="label" weight="bold" tabular style={styles.pickPrice}>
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
          <FoundRow icon="spell-check" title={didYouMean} detail="Did you mean this?" onPress={() => onSearch(didYouMean)} />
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
          <Heading>Categories</Heading>
          {categories.map((item) => (
            <FoundRow key={item.id} image={item.imageUrl} typed={typed} title={item.title} onPress={then(() => openCategory(item))} />
          ))}
        </View>
      ) : null}
      {stores.length ? (
        <View style={side}>
          <Heading>Shops</Heading>
          {stores.map((item) => (
            <FoundRow
              key={item.id}
              round
              image={item.imageUrl}
              typed={typed}
              title={item.title}
              detail={item.detail}
              onPress={then(() => openFoundShop(item))}
            />
          ))}
        </View>
      ) : null}
      {services.length ? (
        <View style={side}>
          <Heading>Services</Heading>
          {services.map((item) => (
            <FoundRow
              key={item.id}
              image={item.imageUrl}
              typed={typed}
              title={item.title}
              detail={item.detail}
              onPress={then(() => openFoundService(item))}
            />
          ))}
        </View>
      ) : null}
      {guides.length ? (
        <View style={side}>
          <Heading>Guides and videos</Heading>
          {guides.map((item) => (
            <FoundRow key={item.id} icon="book-open" typed={typed} title={item.title} onPress={then(() => openResource(item.slug))} />
          ))}
        </View>
      ) : null}
      {any ? null : (
        <View style={[side, styles.none]}>
          <Txt variant="subheading">Nothing for “{typed.trim()}”</Txt>
          <Txt variant="label" weight="regular" color="muted">
            Check the spelling, or try a broader word.
          </Txt>
          <RowGroup style={styles.ask}>
            <AskRow />
          </RowGroup>
        </View>
      )}
    </View>
  );
}

const PICK = 116;
const PHOTO = 44;

const styles = StyleSheet.create({
  start: { gap: 26, paddingTop: 8 },
  tight: { marginBottom: 8 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  ask: { marginTop: 14 },
  found: { gap: 22, paddingTop: 6 },
  heading: { marginBottom: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 14, minHeight: 58 },
  photo: { width: PHOTO, height: PHOTO, borderRadius: radius.md, borderCurve: "continuous" },
  round: { borderRadius: PHOTO / 2 },
  icon: { alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, gap: 2 },
  pick: { width: PICK },
  pickPhoto: { width: PICK, height: PICK, borderRadius: radius.lg, borderCurve: "continuous" },
  pickPrice: { marginTop: 8 },
  none: { gap: 4, paddingTop: 8 },
});
