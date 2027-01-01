import { Icon, Media, Press, Txt } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

type Which = "logo" | "banner";

/** The top of the shop's page as shoppers will see it. It follows the form, and tapping a photo changes it. */
export function StoreBrandingFields({
  name,
  logo,
  banner,
  onPick,
  description,
  facts = [],
  note,
}: {
  name: string;
  logo: string;
  banner: string;
  onPick: (which: Which, uri: string, file: PickedFile) => void;
  description?: string;
  /** Short lines under the name: what it sells, where it is, when it is open. */
  facts?: (string | null | undefined)[];
  /** Said to shoppers in place of the hours, such as being away. */
  note?: string | null;
}) {
  const { colors } = useTheme();
  const [picking, setPicking] = useState<Which | null>(null);
  const shown = facts.filter(Boolean);

  return (
    <View style={[styles.page, { borderColor: colors.line }]}>
      <Press
        onPress={() => setPicking("banner")}
        sink={0.99}
        accessibilityLabel={banner ? "Change the cover photo" : "Add a cover photo"}
        style={[styles.banner, { backgroundColor: colors.surfaceMuted }]}
      >
        {banner ? <Media source={banner} name={name} style={StyleSheet.absoluteFill} /> : null}
        <View style={[styles.pill, { backgroundColor: colors.surface }]}>
          <Icon name="camera" size={16} />
          <Txt variant="caption" weight="bold">
            {banner ? "Change cover" : "Add a cover"}
          </Txt>
        </View>
      </Press>
      <View style={styles.body}>
        <Press
          onPress={() => setPicking("logo")}
          accessibilityLabel={logo ? "Change the logo" : "Add a logo"}
          style={[styles.logo, { borderColor: colors.background, backgroundColor: colors.background }]}
        >
          <Media source={logo || null} name={name || "Shop"} style={styles.logoPhoto} />
          <View style={[styles.logoChange, { backgroundColor: colors.foreground, borderColor: colors.background }]}>
            <Icon name="camera" size={13} color={colors.background} />
          </View>
        </Press>
        <Txt variant="heading" accessibilityRole="none">
          {name.trim() || "Your shop’s name"}
        </Txt>
        {shown.length ? (
          <Txt variant="small" color="muted">
            {shown.join("\n")}
          </Txt>
        ) : null}
        {description?.trim() ? <Txt variant="label" weight="regular">{description.trim()}</Txt> : null}
        {note ? (
          <Txt variant="label" color="warning">
            {note}
          </Txt>
        ) : null}
      </View>
      <PhotoSourceSheet
        open={picking !== null}
        onClose={() => setPicking(null)}
        title={picking === "logo" ? "Your logo" : "Your cover photo"}
        aspect={picking === "logo" ? [1, 1] : [3, 1]}
        onPicked={([photo]) => picking && onPick(picking, photo.uri, photo)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", overflow: "hidden" },
  banner: { aspectRatio: 3, overflow: "hidden" },
  pill: { position: "absolute", right: 10, bottom: 10, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 32, borderRadius: radius.full, paddingHorizontal: 12 },
  body: { paddingHorizontal: 14, paddingBottom: 14, gap: 3 },
  logo: { width: 68, height: 68, borderRadius: radius.lg, borderWidth: 3, marginTop: -34, marginLeft: -3, marginBottom: 6 },
  logoPhoto: { flex: 1, borderRadius: radius.lg - 3, overflow: "hidden" },
  logoChange: { position: "absolute", right: -8, bottom: -6, width: 28, height: 28, borderRadius: 14, borderWidth: 2, alignItems: "center", justifyContent: "center" },
});
