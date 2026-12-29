import { openResource } from "@/components/help/resources/ResourceRow";
import { ErrorState, formatPrice, Icon, Media, Press, RowSkeleton, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { searchHistory } from "@/hooks/deviceLists";
import type { StockedCategory } from "@/hooks/useStockedCategories";
import { SHORTEST_QUERY, useSearchSuggestions } from "@/hooks/useSearch";
import { initialsFrom, openCategory } from "@/utils/categoryNavigation";
import { openProductDetail } from "@/utils/productNavigation";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";

function Row({
  title,
  detail,
  end,
  icon,
  image,
  onPress,
  onRemove,
}: {
  title: string;
  detail?: string;
  end?: string;
  icon?: IconName;
  image?: React.ComponentProps<typeof Media>["source"];
  onPress: () => void;
  onRemove?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.line}>
      <Press sink={0.99} onPress={onPress} accessibilityLabel={[title, detail, end].filter(Boolean).join(", ")} style={styles.row}>
        {icon ? (
          <View style={styles.icon}>
            <Icon name={icon} size={18} color={colors.muted} />
          </View>
        ) : (
          <Media source={image} name={initialsFrom(title)} width={44} style={styles.photo} />
        )}
        <View style={styles.words}>
          <Txt variant="label" numberOfLines={1}>
            {title}
          </Txt>
          {detail ? (
            <Txt variant="small" color="muted" numberOfLines={1}>
              {detail}
            </Txt>
          ) : null}
        </View>
        {end ? (
          <Txt variant="label" weight="semibold" tabular>
            {end}
          </Txt>
        ) : null}
      </Press>
      {onRemove ? (
        <Press onPress={onRemove} accessibilityLabel={`Remove ${title} from recent searches`} style={styles.remove}>
          <Icon name="x" size={16} color={colors.muted} />
        </Press>
      ) : null}
    </View>
  );
}

function Group({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  return (
    <View style={styles.group}>
      <View style={styles.head}>
        <Txt variant="small" color="muted" weight="medium" accessibilityRole="header">
          {title}
        </Txt>
        {action ? (
          <Press onPress={onAction} hitSlop={12} accessibilityLabel={`${action} ${title.toLowerCase()}`}>
            <Txt variant="small" weight="semibold">
              {action}
            </Txt>
          </Press>
        ) : null}
      </View>
      {children}
    </View>
  );
}

/** Before anything is typed: what this phone searched for last, then ways to look around. */
export function SearchStart({ categories, onSearch }: { categories: StockedCategory[]; onSearch: (words: string) => void }) {
  const recent = searchHistory.useItems();
  return (
    <>
      {recent.length ? (
        <Group title="Recent searches" action="Clear" onAction={searchHistory.clear}>
          {recent.map((words) => (
            <Row key={words} icon="history" title={words} onPress={() => onSearch(words)} onRemove={() => searchHistory.remove(words)} />
          ))}
        </Group>
      ) : null}
      {categories.length ? (
        <Group title="Browse">
          {categories.slice(0, 8).map((category) => (
            <Row key={category.id} image={category.imageUrl ?? category.productPhoto} title={category.title} detail={category.subtitle} onPress={() => openCategory(category)} />
          ))}
        </Group>
      ) : null}
    </>
  );
}

/** While someone types: everything on ODOS the words could mean, each going straight there. */
export function SearchSuggestions({ typed, onSearch }: { typed: string; onSearch: (words: string) => void }) {
  const found = useSearchSuggestions(typed);
  const { products, services, stores, categories, guides, didYouMean, query, isWaiting, problem, refresh } = found;
  if (typed.trim().length < SHORTEST_QUERY) return null;
  const any = products.length + services.length + stores.length + categories.length + guides.length > 0;

  // Rows from the last word stay while the next one loads, so the list does not blink at each letter.
  if (problem && !any) return <ErrorState error={problem} compact onRetry={() => void refresh()} />;
  if (isWaiting && !any) {
    return (
      <View accessibilityLabel="Searching">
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
    <>
      {didYouMean ? (
        <Group title="Did you mean">
          <Row icon="search" title={didYouMean} onPress={() => onSearch(didYouMean)} />
        </Group>
      ) : null}
      {categories.length ? (
        <Group title="Categories">
          {categories.map((item) => (
            <Row key={item.id} image={item.imageUrl} title={item.title} onPress={then(() => openCategory(item))} />
          ))}
        </Group>
      ) : null}
      {stores.length ? (
        <Group title="Stores">
          {stores.map((item) => (
            <Row
              key={item.id}
              image={item.imageUrl}
              title={item.title}
              detail={item.detail}
              onPress={then(() => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: item.id, title: item.title } }))}
            />
          ))}
        </Group>
      ) : null}
      {services.length ? (
        <Group title="Services">
          {services.map((item) => (
            <Row
              key={item.id}
              image={item.imageUrl}
              title={item.title}
              detail={item.detail}
              onPress={then(() => router.push({ pathname: "/(root)/screens/services/[serviceId]", params: { serviceId: item.id } }))}
            />
          ))}
        </Group>
      ) : null}
      {products.length ? (
        <Group title="Products">
          {products.map((item) => (
            <Row
              key={item.id}
              image={item.image}
              title={item.title}
              detail={item.category}
              end={typeof item.price === "number" ? formatPrice(item.price) : undefined}
              onPress={then(() =>
                openProductDetail(item, { sourceScreen: "search_suggestions", storeId: item.storeId, searchQuery: query, eventType: "search_result_click" }),
              )}
            />
          ))}
        </Group>
      ) : null}
      {guides.length ? (
        <Group title="Guides and videos">
          {guides.map((item) => (
            <Row key={item.id} icon="book-open" title={item.title} onPress={then(() => openResource(item.slug))} />
          ))}
        </Group>
      ) : null}
      {any ? (
        <Row icon="search" title={`See all results for “${typed.trim()}”`} onPress={() => onSearch(typed)} />
      ) : (
        <View style={styles.none}>
          <Txt variant="subheading">No matches for “{typed.trim()}”</Txt>
          <Txt variant="label" weight="regular" color="muted">
            Check the spelling, or search for something broader.
          </Txt>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  group: { marginBottom: 20 },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 32 },
  line: { flexDirection: "row", alignItems: "center" },
  row: { flex: 1, flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56 },
  icon: { width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  photo: { width: 44, height: 44, borderRadius: radius.md },
  words: { flex: 1, minWidth: 0 },
  remove: { width: 44, height: 48, alignItems: "center", justifyContent: "center" },
  none: { gap: 4, paddingVertical: 32 },
});
