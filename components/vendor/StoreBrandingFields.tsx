import { Icon, Media, Press, Txt } from "@/components/ui";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { PickedFile } from "@/utils/sellerFiles";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

type Which = "logo" | "banner";

/** The logo and cover as they sit on the store page. Tap either to change it. */
export function StoreBrandingFields({
  name,
  logo,
  banner,
  onPick,
}: {
  name: string;
  logo: string;
  banner: string;
  onPick: (which: Which, uri: string, file: PickedFile) => void;
}) {
  const { colors } = useTheme();
  const [picking, setPicking] = useState<Which | null>(null);
  const cover = (
    <View style={[styles.change, { backgroundColor: colors.scrim }]}>
      <Icon name="camera" size={18} color={colors.onImage} />
    </View>
  );

  return (
    <View>
      <Press
        onPress={() => setPicking("banner")}
        sink={0.99}
        accessibilityLabel={banner ? "Change the cover banner" : "Add a cover banner"}
        style={[styles.banner, { backgroundColor: colors.surfaceMuted, borderColor: colors.line }]}
      >
        {banner ? (
          <Media source={banner} name={name} style={StyleSheet.absoluteFill} />
        ) : (
          <View style={styles.empty}>
            <Icon name="image" size={22} color={colors.muted} />
            <Txt variant="label" color="muted">
              Add a cover banner
            </Txt>
          </View>
        )}
        {banner ? <View style={styles.bannerChange}>{cover}</View> : null}
      </Press>
      <View style={styles.logoRow}>
        <Press
          onPress={() => setPicking("logo")}
          accessibilityLabel={logo ? "Change the logo" : "Add a logo"}
          style={[styles.logo, { borderColor: colors.background, backgroundColor: colors.surfaceMuted }]}
        >
          <Media source={logo || null} name={name || "Store"} style={styles.logoPhoto} />
          <View style={styles.logoChange}>{cover}</View>
        </Press>
        <Txt variant="small" color="muted" style={styles.words}>
          Shoppers know a store by its logo. Use a clear one, and a wide photo for the cover.
        </Txt>
      </View>
      <PhotoSourceSheet
        open={picking !== null}
        onClose={() => setPicking(null)}
        title={picking === "logo" ? "Store logo" : "Cover banner"}
        aspect={picking === "logo" ? [1, 1] : [3, 1]}
        onPicked={([photo]) => picking && onPick(picking, photo.uri, photo)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { aspectRatio: 3, borderRadius: radius.lg, borderWidth: 1, overflow: "hidden" },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", gap: 6 },
  bannerChange: { position: "absolute", right: 10, top: 10 },
  change: { width: 32, height: 32, borderRadius: radius.full, alignItems: "center", justifyContent: "center" },
  logoRow: { flexDirection: "row", alignItems: "flex-start", gap: 14, marginTop: -28, paddingLeft: 14 },
  logo: { width: 84, height: 84, borderRadius: radius.lg, borderWidth: 3 },
  logoPhoto: { flex: 1, borderRadius: radius.lg - 3, overflow: "hidden" },
  logoChange: { position: "absolute", right: -8, bottom: -8 },
  words: { flex: 1, paddingTop: 36 },
});
