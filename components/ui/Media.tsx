import { resolveCatalogImage } from "@/constants/catalogImages";
import CommerceImage from "@/components/media/CommerceImage";
import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import React, { useState } from "react";
import { StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";

const STOCK_PHOTO = resolveCatalogImage(null);

// The website's oklch(0.58 0.1 hue) wheel, as hex. White reads on every one.
const TINTS = ["#b0606a", "#ad6445", "#977331", "#768234", "#4d8b53", "#1f8e79", "#128a9a", "#4181b0", "#6876b4", "#8b6aa8", "#a4618e"];

function tintFor(name: string) {
  let hash = 0;
  for (const letter of name) hash = (hash * 31 + letter.charCodeAt(0)) | 0;
  return TINTS[Math.abs(hash) % TINTS.length];
}

function monogram(name: string) {
  const words = name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  return words
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join("");
}

export type MediaProps = {
  /** An address, or whatever an image source helper returned. */
  source?: string | ImageSourcePropType | null;
  /** Gives the initials and colour when there is no photo, or it fails. */
  name: string;
  /** Size and corners, such as `{ aspectRatio: 1, borderRadius: radius.lg }`. */
  style?: StyleProp<ViewStyle>;
  /** Said by screen readers. Leave out when the name is written beside it. */
  alt?: string;
  fit?: "cover" | "contain";
  /** Laid-out width in points, when known: skips a measuring pass. */
  width?: number;
  children?: React.ReactNode;
};

/** A photo that fills its box, or the initials of what it would have shown. */
export function Media({ source, name, style, alt, fit = "cover", width, children }: MediaProps) {
  const { colors } = useTheme();
  const key = typeof source === "string" ? source : ((source as { uri?: string } | null)?.uri ?? null);
  const [failed, setFailed] = useState<string | null>(null);
  // Source helpers answer a missing photo with one stock picture; initials say more.
  const empty = !source || source === STOCK_PHOTO || (typeof source === "object" && "uri" in source && !source.uri);
  const shown = !empty && !(key && failed === key);

  return (
    <View
      accessible={Boolean(alt)}
      accessibilityRole={alt ? "image" : undefined}
      accessibilityLabel={alt}
      style={[styles.box, { backgroundColor: colors.surfaceMuted }, style]}
    >
      {shown ? (
        <CommerceImage
          source={typeof source === "string" ? { uri: source } : source}
          style={StyleSheet.absoluteFill}
          contentFit={fit}
          displayWidth={width}
          onError={() => setFailed(key)}
        />
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.initials, { backgroundColor: tintFor(name) }]}>
          <Txt variant="heading" maxFontSizeMultiplier={1} style={[{ color: colors.onImage }, width && width < 56 ? styles.small : null]}>
            {monogram(name)}
          </Txt>
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { overflow: "hidden" },
  initials: { alignItems: "center", justifyContent: "center" },
  small: { fontSize: 14, lineHeight: 18, letterSpacing: 0 },
});
