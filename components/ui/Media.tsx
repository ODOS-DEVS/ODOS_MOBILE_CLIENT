import { resolveCatalogImage } from "@/constants/catalogImages";
import CommerceImage from "@/components/media/CommerceImage";
import { Txt } from "@/components/ui/Txt";
import { useTheme } from "@/context/ThemeContext";
import React, { useState } from "react";
import { StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from "react-native";

const STOCK_PHOTO = resolveCatalogImage(null);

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
  /** Gives the initials when there is no photo, or it fails. */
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
        <View style={[StyleSheet.absoluteFill, styles.initials]}>
          <Txt variant="heading" maxFontSizeMultiplier={1} style={[{ color: colors.muted }, width && width < 56 ? styles.small : null]}>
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
