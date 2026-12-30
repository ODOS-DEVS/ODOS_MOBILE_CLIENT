import { Awning } from "@/components/brand/Awning";
import { Icon, Media, Press, Txt } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { clothFor, radius } from "@/constants/theme";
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
  const [width, setWidth] = useState(0);
  const { fill, ink } = clothFor(name || "Shop");
  const shown = facts.filter(Boolean);

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={[styles.page, { backgroundColor: colors.surfaceMuted }]}>
      <Press
        onPress={() => setPicking("banner")}
        sink={0.99}
        accessibilityLabel={banner ? "Change the cover photo" : "Add a cover photo"}
        style={[styles.banner, { backgroundColor: fill }]}
      >
        {banner ? <Media source={banner} name={name} style={StyleSheet.absoluteFill} /> : null}
        {!banner && width ? <Awning width={width} fill={fill} /> : null}
        <View style={[styles.pill, { backgroundColor: banner ? colors.surface : ink }]}>
          <Icon name="camera" size={16} color={banner ? colors.foreground : fill} />
          <Txt variant="caption" weight="bold" style={{ color: banner ? colors.foreground : fill }}>
            {banner ? "Change cover" : "Add a cover"}
          </Txt>
        </View>
      </Press>
      <View style={styles.body}>
        <Press
          onPress={() => setPicking("logo")}
          accessibilityLabel={logo ? "Change the logo" : "Add a logo"}
          style={[styles.logo, { borderColor: colors.surfaceMuted, backgroundColor: colors.surfaceMuted }]}
        >
          <Media source={logo || null} name={name || "Shop"} style={styles.logoPhoto} />
          <View style={[styles.logoChange, { backgroundColor: colors.foreground, borderColor: colors.surfaceMuted }]}>
            <Icon name="camera" size={14} color={colors.background} />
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
  page: { borderRadius: radius.xl, borderCurve: "continuous", overflow: "hidden" },
  banner: { aspectRatio: 2.4, overflow: "hidden" },
  pill: { position: "absolute", right: 12, bottom: 12, flexDirection: "row", alignItems: "center", gap: 6, minHeight: 34, borderRadius: radius.full, paddingHorizontal: 12 },
  body: { paddingHorizontal: 18, paddingBottom: 20, gap: 4 },
  logo: { width: 88, height: 88, borderRadius: radius.lg, borderWidth: 4, marginTop: -48, marginLeft: -4, marginBottom: 6 },
  logoPhoto: { flex: 1, borderRadius: radius.lg - 4, overflow: "hidden" },
  logoChange: { position: "absolute", right: -10, bottom: -6, width: 32, height: 32, borderRadius: 16, borderWidth: 3, alignItems: "center", justifyContent: "center" },
});
