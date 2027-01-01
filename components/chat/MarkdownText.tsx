import { openLink } from "@/components/help/resources/openLink";
import { Txt } from "@/components/ui";
import React, { useMemo } from "react";
import { StyleSheet, View, type StyleProp, type TextStyle } from "react-native";

type InlineToken =
  | { type: "text"; value: string }
  | { type: "bold"; value: string }
  | { type: "code"; value: string }
  | { type: "link"; value: string; url: string };

const BOLD_RE = /\*\*(.+?)\*\*/;
const CODE_RE = /`([^`]+)`/;
const URL_RE = /(https?:\/\/[^\s)]+)/;
const INLINE_RE = new RegExp(
  `${BOLD_RE.source}|${CODE_RE.source}|${URL_RE.source}`,
  "g",
);

function tokenizeInline(text: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  INLINE_RE.lastIndex = 0;
  while ((match = INLINE_RE.exec(text))) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: text.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      tokens.push({ type: "bold", value: match[1] });
    } else if (match[2] !== undefined) {
      tokens.push({ type: "code", value: match[2] });
    } else if (match[3] !== undefined) {
      tokens.push({ type: "link", value: match[3], url: match[3] });
    }
    lastIndex = INLINE_RE.lastIndex;
  }
  if (lastIndex < text.length) {
    tokens.push({ type: "text", value: text.slice(lastIndex) });
  }
  return tokens.length ? tokens : [{ type: "text", value: text }];
}

type Block = { type: "paragraph"; text: string } | { type: "list"; items: string[]; numbered: boolean };

const BULLET_RE = /^[-*•]\s+(.*)$/;
const NUMBERED_RE = /^\d+[.)]\s+(.*)$/;

function parseBlocks(content: string): Block[] {
  const lines = content.split("\n");
  const blocks: Block[] = [];
  let paragraphBuffer: string[] = [];
  let listBuffer: string[] = [];
  let numbered = false;

  const flushParagraph = () => {
    if (paragraphBuffer.length) {
      blocks.push({ type: "paragraph", text: paragraphBuffer.join(" ").trim() });
      paragraphBuffer = [];
    }
  };
  const flushList = () => {
    if (listBuffer.length) {
      blocks.push({ type: "list", items: listBuffer, numbered });
      listBuffer = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const numberedMatch = NUMBERED_RE.exec(line);
    const bulletMatch = numberedMatch ?? BULLET_RE.exec(line);
    if (bulletMatch) {
      flushParagraph();
      if (listBuffer.length && numbered !== Boolean(numberedMatch)) flushList();
      numbered = Boolean(numberedMatch);
      listBuffer.push(bulletMatch[1]);
    } else {
      flushList();
      paragraphBuffer.push(line);
    }
  }
  flushParagraph();
  flushList();
  return blocks;
}

function Run({ text, style }: { text: string; style?: StyleProp<TextStyle> }) {
  return (
    <Txt style={style}>
      {tokenizeInline(text).map((token, index) => {
        if (token.type === "bold") {
          return (
            <Txt key={index} weight="semibold" style={style}>
              {token.value}
            </Txt>
          );
        }
        if (token.type === "link") {
          return (
            <Txt key={index} accessibilityRole="link" onPress={() => openLink(token.url)} style={[style, styles.link]}>
              {token.value}
            </Txt>
          );
        }
        return token.value;
      })}
    </Txt>
  );
}

/** The little formatting an answer uses: paragraphs, lists, bold and links. */
export default function MarkdownText({ content, style }: { content: string; style?: StyleProp<TextStyle> }) {
  const blocks = useMemo(() => parseBlocks(content), [content]);
  return (
    <View style={styles.blocks}>
      {blocks.map((block, index) =>
        block.type === "paragraph" ? (
          <Run key={index} text={block.text} style={style} />
        ) : (
          <View key={index} style={styles.list}>
            {block.items.map((item, at) => (
              <View key={at} style={styles.item}>
                <Txt style={style}>{block.numbered ? `${at + 1}.` : "•"}</Txt>
                <View style={styles.words}>
                  <Run text={item} style={style} />
                </View>
              </View>
            ))}
          </View>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  blocks: { gap: 8 },
  list: { gap: 4 },
  item: { flexDirection: "row", gap: 8 },
  words: { flex: 1 },
  link: { textDecorationLine: "underline" },
});
