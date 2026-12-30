import { Disclosure } from "@/components/help/Disclosure";
import { Icon, Media, Txt } from "@/components/ui";
import { clothFor, radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ResourceBlock } from "@/types/resources";
import { parseInline } from "@/utils/resources/body";
import React from "react";
import { StyleSheet, View } from "react-native";
import { canOpenLink, openLink } from "./openLink";

/** Text with bold, italics and links. Whatever else an editor typed stays plain words. */
export function InlineText({ text }: { text: string }) {
  return (
    <Txt style={styles.prose}>
      {parseInline(text).map((token, index) => {
        if (token.type === "bold") {
          return (
            <Txt key={index} weight="semibold" style={styles.prose}>
              {token.text}
            </Txt>
          );
        }
        if (token.type === "link" && canOpenLink(token.href)) {
          return (
            <Txt key={index} weight="medium" color="accentInk" accessibilityRole="link" onPress={() => openLink(token.href)} style={[styles.prose, styles.link]}>
              {token.text}
            </Txt>
          );
        }
        // Montserrat has no italic in the app, so emphasis is weight.
        return token.type === "italic" ? (
          <Txt key={index} weight="medium" style={styles.prose}>
            {token.text}
          </Txt>
        ) : (
          token.text
        );
      })}
    </Txt>
  );
}

function Picture({ url, alt }: { url: string; alt: string }) {
  if (!url.startsWith("https://")) return null;
  return <Media source={url} name={alt} alt={alt || undefined} fit="contain" style={styles.picture} />;
}

/** Steps on a rail: the line says they come one after another. */
export function Steps({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const steps = React.Children.toArray(children);
  return (
    <View>
      {steps.map((step, index) => (
        <View key={index} style={styles.step}>
          <View style={styles.rail}>
            <View style={[styles.number, { backgroundColor: clothFor(String(index), index).fill }]}>
              <Txt variant="label" weight="extrabold" tabular maxFontSizeMultiplier={1.2} style={{ color: clothFor(String(index), index).ink }}>
                {index + 1}
              </Txt>
            </View>
            {index < steps.length - 1 ? <View style={[styles.line, { backgroundColor: colors.line }]} /> : null}
          </View>
          <View style={[styles.stepBody, index < steps.length - 1 ? styles.stepGap : null]}>{step}</View>
        </View>
      ))}
    </View>
  );
}

function Block({ block }: { block: ResourceBlock }) {
  const { colors } = useTheme();
  switch (block.type) {
    case "paragraph":
      return <InlineText text={block.text} />;
    case "heading":
      return (
        <Txt variant="heading" style={styles.heading}>
          {block.text}
        </Txt>
      );
    case "tip":
      return (
        <View style={[styles.tip, { backgroundColor: colors.surfaceMuted }]}>
          <Icon name="lightbulb" size={18} color={colors.foreground} />
          <View style={styles.fill}>
            <InlineText text={block.text} />
          </View>
        </View>
      );
    case "image":
      return (
        <View style={styles.figure}>
          <Picture url={block.url} alt={block.caption ?? ""} />
          {block.caption ? (
            <Txt variant="small" color="muted">
              {block.caption}
            </Txt>
          ) : null}
        </View>
      );
    case "list":
      return (
        <View style={styles.list}>
          {block.items.map((item, index) => (
            <View key={index} style={styles.point}>
              <View style={[styles.dot, { backgroundColor: colors.muted }]} />
              <View style={styles.fill}>
                <InlineText text={item} />
              </View>
            </View>
          ))}
        </View>
      );
    case "steps":
      return (
        <Steps>
          {block.items.map((step, index) => (
            <View key={index} style={styles.stepWords}>
              {step.title ? <Txt variant="subheading">{step.title}</Txt> : null}
              {step.text ? <InlineText text={step.text} /> : null}
              {step.imageUrl ? <Picture url={step.imageUrl} alt={step.title} /> : null}
            </View>
          ))}
        </Steps>
      );
    case "qa":
      return (
        <View style={[styles.questions, { borderTopColor: colors.line }]}>
          {block.items.map((item, index) => (
            <Disclosure key={index} title={item.q}>
              <InlineText text={item.a} />
            </Disclosure>
          ))}
        </View>
      );
    default:
      return null;
  }
}

/** The article. `onPlace` reports where each part starts, for "On this page". */
export function ResourceBody({ blocks, onPlace }: { blocks: ResourceBlock[]; onPlace?: (block: number, y: number) => void }) {
  return (
    <View style={styles.body}>
      {blocks.map((block, index) => (
        <View key={index} onLayout={(event) => onPlace?.(index, event.nativeEvent.layout.y)}>
          <Block block={block} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: 18 },
  prose: { lineHeight: 25 },
  link: { textDecorationLine: "underline" },
  heading: { paddingTop: 12 },
  tip: { flexDirection: "row", gap: 12, padding: 14, borderRadius: radius.lg },
  fill: { flex: 1, minWidth: 0 },
  figure: { gap: 8 },
  picture: { width: "100%", aspectRatio: 16 / 10, borderRadius: radius.lg },
  list: { gap: 8 },
  point: { flexDirection: "row", gap: 12 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 10 },
  step: { flexDirection: "row", gap: 14 },
  rail: { alignItems: "center" },
  number: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center" },
  line: { flex: 1, width: 1 },
  stepBody: { flex: 1, minWidth: 0, paddingTop: 3 },
  stepGap: { paddingBottom: 24 },
  stepWords: { gap: 6 },
  questions: { borderTopWidth: 1 },
});
