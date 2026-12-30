import { formatMoney, haptic, Icon, Press, spring, Txt, useReducedMotion } from "@/components/ui";
import { cloth, radius, type ClothName } from "@/constants/theme";
import { useProfile } from "@/context/ProfileContext";
import { useLoyalty } from "@/hooks/useLoyalty";
import { router, type Href } from "expo-router";
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withSpring } from "react-native-reanimated";

/** Each level's name and cloth, wherever the level is shown. */
export const LEVELS: Record<string, { name: string; cloth: ClothName }> = {
  bronze: { name: "Bronze", cloth: "dot" },
  silver: { name: "Silver", cloth: "sky" },
  gold: { name: "Gold", cloth: "maize" },
};
export const levelOf = (tier: string) => LEVELS[tier] ?? { name: tier, cloth: "rose" as ClothName };

/** A cloth wallet: the balance on its front, and the loyalty card sticking out of it. */
export function WalletPocket({ onOpen, children }: { /** Given where the wallet leads somewhere. */ onOpen?: () => void; children?: React.ReactNode }) {
  const { customerWallet } = useProfile();
  const { account } = useLoyalty();
  const reduced = useReducedMotion();
  const level = levelOf(account?.tier_level ?? "bronze");
  const card = cloth[level.cloth];
  const { fill, ink, soft } = cloth.indigo;
  const balance = customerWallet ? formatMoney(customerWallet.available_balance) : null;

  // The card slides up out of the pocket once it is known.
  const known = Boolean(account);
  const out = useSharedValue(0);
  useEffect(() => {
    if (known) out.set(reduced ? 1 : withDelay(180, withSpring(1, spring.settle)));
  }, [known, out, reduced]);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - out.value) * 56 }] }));

  const front = (
    <>
      <View pointerEvents="none" style={[styles.stitch, { borderColor: soft }]} />
      <View style={styles.top}>
        <Txt variant="label" style={{ color: ink }}>
          In your wallet
        </Txt>
        <View style={[styles.strap, { backgroundColor: soft }]}>
          <View style={[styles.clasp, { backgroundColor: cloth.dot.fill }]} />
        </View>
      </View>
      <View style={styles.sum}>
        <Txt variant="display" tabular numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3} style={[styles.grow, { color: ink }]}>
          {balance ?? "Wallet"}
        </Txt>
        {onOpen ? <Icon name="arrow-right" size={24} strokeWidth={2.6} color={ink} /> : null}
      </View>
      {children}
    </>
  );

  return (
    <View>
      <Animated.View style={slide}>
        <Press
          onPress={() => {
            haptic.tap();
            router.push("/(root)/screens/loyalty" as Href);
          }}
          accessibilityLabel={account ? `${level.name} level, ${account.total_points.toLocaleString("en-GH")} points` : "Rewards"}
          accessibilityHint="Opens your rewards"
          style={[styles.card, { backgroundColor: card.fill }]}
        >
          <Txt variant="subheading" maxFontSizeMultiplier={1.3} numberOfLines={1} style={[styles.grow, { color: card.ink }]}>
            {account ? `${level.name} level` : "Rewards"}
          </Txt>
          {account ? (
            <Txt variant="label" weight="bold" tabular maxFontSizeMultiplier={1.3} style={{ color: card.ink }}>
              {account.total_points.toLocaleString("en-GH")} points
            </Txt>
          ) : null}
        </Press>
      </Animated.View>
      {onOpen ? (
        <Press onPress={onOpen} sink={0.985} accessibilityLabel={`Wallet, ${balance ?? "open"}`} style={[styles.pocket, { backgroundColor: fill }]}>
          {front}
        </Press>
      ) : (
        <View style={[styles.pocket, { backgroundColor: fill }]}>{front}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: "row", alignItems: "flex-start", gap: 12, minHeight: 88, marginHorizontal: 14, marginBottom: -36, paddingHorizontal: 18, paddingTop: 14, borderRadius: radius.lg, borderCurve: "continuous" },
  pocket: { borderRadius: radius.xl, borderCurve: "continuous", paddingLeft: 24, paddingRight: 24, paddingTop: 22, paddingBottom: 24, gap: 6, overflow: "hidden" },
  stitch: { position: "absolute", top: 7, left: 7, right: 7, bottom: 7, borderWidth: 1.5, borderStyle: "dashed", borderRadius: radius.xl - 7 },
  top: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 36 },
  strap: { width: 64, height: 36, marginRight: -24, paddingLeft: 11, justifyContent: "center", borderTopLeftRadius: 18, borderBottomLeftRadius: 18 },
  clasp: { width: 15, height: 15, borderRadius: 8 },
  sum: { flexDirection: "row", alignItems: "center", gap: 12 },
  grow: { flex: 1 },
});
