import { Button, haptic, Icon, Press, Txt, type IconName } from "@/components/ui";
import { cloth, clothFor, radius } from "@/constants/theme";
import type { Address } from "@/context/ProfileContext";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";

/** What kind of place its name says it is. */
function placeIcon(label: string): IconName {
  if (/home|house|flat|hostel/i.test(label)) return "house";
  if (/work|office|job/i.test(label)) return "briefcase";
  if (/shop|store/i.test(label)) return "store";
  return "map-pin";
}

/** One place. The main one wears cloth. */
export function AddressCard({
  address,
  busy,
  onEdit,
  onMore,
  onUse,
}: {
  address: Address;
  busy: boolean;
  onEdit: () => void;
  onMore: () => void;
  /** Given while choosing where an order goes. */
  onUse?: () => void;
}) {
  const { colors } = useTheme();
  const name = address.label ?? "Address";
  const main = address.isDefault;
  const ink = main ? cloth.sky.ink : colors.foreground;
  const badge = main ? { fill: cloth.sky.ink, ink: cloth.sky.fill } : clothFor(address.id);
  const where = [address.houseNumber, address.street, address.area, address.city].filter(Boolean).join(", ");
  return (
    <View style={[styles.card, { backgroundColor: main ? cloth.sky.fill : colors.surfaceMuted }]}>
      <View style={styles.top}>
        <View style={[styles.mark, { backgroundColor: badge.fill }]}>
          <Icon name={placeIcon(name)} size={24} strokeWidth={2.2} color={badge.ink} />
        </View>
        <Press onPress={onEdit} sink={0.99} accessibilityLabel={`${name}, ${where}`} accessibilityHint="Changes this address" style={styles.words}>
          <Txt variant="heading" accessibilityRole="none" numberOfLines={2} style={{ color: ink }}>
            {name}
          </Txt>
          {main ? (
            <Txt variant="caption" weight="bold" style={{ color: ink }}>
              Chosen first
            </Txt>
          ) : null}
        </Press>
        {busy ? <ActivityIndicator color={ink} style={styles.busy} /> : (
          <Press
            onPress={() => {
              haptic.tap();
              onMore();
            }}
            accessibilityLabel={`More for ${name}`}
            style={styles.more}
          >
            <Icon name="ellipsis" size={22} strokeWidth={2.4} color={ink} />
          </Press>
        )}
      </View>
      <View>
        <Txt weight="semibold" style={{ color: ink }}>
          {where}
        </Txt>
        {address.landmark ? (
          <Txt variant="label" weight="regular" style={{ color: ink }}>
            {address.landmark}
          </Txt>
        ) : null}
        <Txt variant="label" weight="regular" style={{ color: ink }}>
          {[address.fullName, address.phone].filter(Boolean).join(", ")}
        </Txt>
      </View>
      {onUse ? <Button full label="Bring it here" accessibilityLabel={`Use ${name}`} onPress={onUse} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 14, padding: 18, borderRadius: radius.xl, borderCurve: "continuous" },
  top: { flexDirection: "row", alignItems: "center", gap: 14 },
  mark: { width: 50, height: 50, borderRadius: radius.md, alignItems: "center", justifyContent: "center" },
  words: { flex: 1, minWidth: 0, minHeight: 48, justifyContent: "center" },
  busy: { width: 48 },
  more: { width: 48, height: 48, marginRight: -8, alignItems: "center", justifyContent: "center" },
});
