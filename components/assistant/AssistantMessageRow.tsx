import { AssistantFace } from "@/components/assistant/AssistantFace";
import { Comparison, FoundOrder, FoundProducts, FoundServices, FoundStore } from "@/components/assistant/AssistantFinds";
import MarkdownText from "@/components/chat/MarkdownText";
import { Button, Chip, IconButton, Txt, useReducedMotion } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import type { AssistantMessage } from "@/types/assistant";
import { screenForAction } from "@/utils/assistantRoutes";
import { router } from "expo-router";
import React, { memo } from "react";
import { StyleSheet, View } from "react-native";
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
  const { products = [], stores = [], services = [], orderIds = [], comparison, suggestedActions = [] } = message;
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

      {orderIds.map((id) => (
        <FoundOrder key={id} id={id} />
      ))}
      {comparison ? <Comparison comparison={comparison} products={products} /> : products.length ? <FoundProducts products={products} /> : null}
      {services.length ? <FoundServices services={services} /> : null}
      {stores.length ? (
        <View style={styles.list}>
          {stores.map((store) => (
            <FoundStore key={store.id} store={store} />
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

      {/* Nothing reaches the team until the person opens the chat, so this offers it and claims no more. */}
      {message.escalatedToSupport && !suggestedActions.some((action) => action.route.includes("support/chat")) ? (
        <View style={styles.wrap}>
          <Chip label="Chat with support" onPress={onSupport} />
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

/** Moves while the shops are being looked through. */
function Searching() {
  return (
    <View style={[styles.row, styles.searching]} accessibilityLiveRegion="polite">
      <AssistantFace size={22} busy />
      <Txt variant="label" weight="regular" color="muted">
        Looking…
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  turn: { gap: 8, marginBottom: 16 },
  bubble: { maxWidth: "88%", borderRadius: 16, borderCurve: "continuous", paddingHorizontal: 13, paddingVertical: 9 },
  mine: { alignSelf: "flex-end", borderBottomRightRadius: 5 },
  theirs: { alignSelf: "flex-start", borderBottomLeftRadius: 5 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  searching: { gap: 12, paddingTop: 6 },
  end: { justifyContent: "flex-end" },
  shrink: { flexShrink: 1 },
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  list: { gap: 8 },
  tools: { gap: 0, marginTop: -4, marginLeft: -10 },
});
