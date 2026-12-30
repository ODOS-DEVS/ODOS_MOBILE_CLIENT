import { AssistantFace } from "@/components/assistant/AssistantFace";
import ProductCard from "@/components/cards/ProductCard";
import MarkdownText from "@/components/chat/MarkdownText";
import { Badge, Button, Chip, IconButton, Media, Press, Txt, useReducedMotion } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { AssistantMessage, AssistantStore } from "@/types/assistant";
import { screenForAction } from "@/utils/assistantRoutes";
import { router } from "expo-router";
import React, { memo } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";

type RowProps = {
  message: AssistantMessage;
  /** The latest answer can be asked for again. */
  last: boolean;
  rateable: boolean;
  onRate: (id: string, rating: 1 | -1) => void;
  onAgain: (id: string) => void;
  onCopy: (text: string) => void;
  onSupport: () => void;
};

/** One turn of the conversation, and whatever was found for it. */
export const AssistantMessageRow = memo(function AssistantMessageRow({ message, last, rateable, onRate, onAgain, onCopy, onSupport }: RowProps) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const mine = message.role === "user";
  const { products = [], stores = [], suggestedActions = [] } = message;
  const settled = !mine && !message.pending && message.id !== "welcome";

  return (
    <Animated.View entering={reduced || message.id === "welcome" ? undefined : FadeInDown.duration(200)} style={styles.turn}>
      <View style={[styles.bubble, mine ? styles.mine : styles.theirs, { backgroundColor: message.failed ? colors.dangerSoft : mine ? colors.foreground : colors.surfaceMuted }]}>
        {mine ? (
          <Txt color={message.failed ? "danger" : "background"}>{message.content}</Txt>
        ) : message.content ? (
          <MarkdownText content={message.content} />
        ) : (
          <Searching />
        )}
      </View>

      {message.failed ? (
        <View style={[styles.row, styles.end]}>
          <Txt variant="small" color="muted" style={styles.shrink}>
            {message.problem ?? "No answer came back."}
          </Txt>
          <Button label="Try again" variant="ghost" size="sm" icon="refresh-cw" onPress={() => onAgain(message.id)} />
        </View>
      ) : null}

      {products.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.shelf}>
          {products.map((product) => (
            <ProductCard
              key={product.id}
              id={product.id}
              image={product.image_url ? { uri: product.image_url } : undefined}
              imageKey={product.image_key ?? undefined}
              imageUrl={product.image_url ?? undefined}
              title={product.title}
              price={product.price}
              oldPrice={product.old_price ?? undefined}
              discount={product.discount ?? undefined}
              rating={product.rating ?? undefined}
              storeId={product.store_id ?? undefined}
              cardWidth={148}
              horizontalSpacing={0}
              sourceScreen="assistant"
              trackingEvent="product_click"
            />
          ))}
        </ScrollView>
      ) : null}

      {stores.length ? (
        <View style={styles.wrap}>
          {stores.map((store) => (
            <StorePill key={store.id} store={store} />
          ))}
        </View>
      ) : null}

      {suggestedActions.length ? (
        <View style={styles.wrap}>
          {suggestedActions.map((action) => (
            <Chip
              key={`${action.label}${action.route}`}
              label={action.label}
              onPress={() => {
                const screen = screenForAction(action);
                if (screen) router.push(screen);
              }}
            />
          ))}
        </View>
      ) : null}

      {message.escalatedToSupport ? (
        <View style={styles.row}>
          <Badge tone="warning" label="Passed to the ODOS support team" />
          <Button label="Open chat" variant="ghost" size="sm" onPress={onSupport} />
        </View>
      ) : null}

      {settled ? (
        <View style={[styles.row, styles.tools]}>
          <IconButton icon="copy" label="Copy answer" size={44} iconSize={18} onPress={() => onCopy(message.content)} />
          {last ? <IconButton icon="refresh-cw" label="Answer again" size={44} iconSize={18} onPress={() => onAgain(message.id)} /> : null}
          {rateable ? (
            <>
              <IconButton icon="thumbs-up" label="Helpful" size={44} iconSize={18} selected={message.feedbackRating === 1} onPress={() => onRate(message.id, 1)} />
              <IconButton icon="thumbs-down" label="Not helpful" size={44} iconSize={18} selected={message.feedbackRating === -1} onPress={() => onRate(message.id, -1)} />
            </>
          ) : null}
        </View>
      ) : null}
    </Animated.View>
  );
});

function StorePill({ store }: { store: AssistantStore }) {
  const { colors } = useTheme();
  return (
    <Press
      onPress={() => router.push({ pathname: "/(root)/screens/stores/[id]", params: { id: store.id } })}
      accessibilityLabel={`Visit ${store.title}`}
      style={[styles.store, { backgroundColor: colors.surfaceMuted }]}
    >
      <Media source={store.image_url} name={store.title} width={28} style={styles.logo} />
      <Txt variant="label" numberOfLines={1} style={styles.shrink}>
        {store.title}
      </Txt>
    </Press>
  );
}

/** Hopping about while the shops are being looked through. */
function Searching() {
  return (
    <View style={[styles.row, styles.searching]} accessibilityLiveRegion="polite">
      <AssistantFace size={22} busy />
      <Txt variant="label" weight="regular" color="muted">
        Looking through the shops…
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  turn: { gap: 8, marginBottom: 16 },
  bubble: { maxWidth: "88%", borderRadius: 22, borderCurve: "continuous", paddingHorizontal: 16, paddingVertical: 10 },
  mine: { alignSelf: "flex-end", borderBottomRightRadius: 6 },
  theirs: { alignSelf: "flex-start", borderBottomLeftRadius: 6 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  searching: { gap: 12, paddingTop: 6 },
  end: { justifyContent: "flex-end" },
  shrink: { flexShrink: 1 },
  bleed: { marginHorizontal: -16 },
  shelf: { gap: 12, paddingHorizontal: 16 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  store: { flexDirection: "row", alignItems: "center", gap: 8, minHeight: 48, maxWidth: "100%", paddingLeft: 8, paddingRight: 16, borderRadius: radius.full },
  logo: { width: 28, height: 28, borderRadius: radius.full },
  tools: { gap: 0, marginTop: -4, marginLeft: -10 },
});
