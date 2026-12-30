import { Icon, Txt } from "@/components/ui";
import { cloth } from "@/constants/theme";
import { useResponsive } from "@/styles/responsive";
import type { Stage } from "@/utils/orderArrival";
import React from "react";
import { StyleSheet, View } from "react-native";
import { OrderPath } from "./OrderPath";

/** More doors than this are said, not drawn. */
const MOST_DOORS = 5;

/** A rider's round: the doors they call at first, then this one. */
function Doors({ before, ink, soft, fill }: { before: number; ink: string; soft: string; fill: string }) {
  const doors = Math.min(before, MOST_DOORS);
  return (
    <View style={styles.doors} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={[styles.rider, { backgroundColor: cloth.dot.fill }]} />
      {Array.from({ length: doors + 1 }, (_, index) => {
        const yours = index === doors;
        return (
          <React.Fragment key={index}>
            <View style={[styles.street, { backgroundColor: soft }]} />
            <View style={[yours ? styles.yours : styles.door, { backgroundColor: yours ? ink : soft }]}>
              <Icon name="house" size={yours ? 22 : 14} color={yours ? fill : ink} strokeWidth={2.4} />
            </View>
          </React.Fragment>
        );
      })}
    </View>
  );
}

/** The top of an order when there is no map to show: where it is and when, in one field of colour. */
export function OrderStage({
  stage,
  when,
  detail,
  stops,
  collecting,
  evidence,
  top,
  bottom,
  height,
}: {
  stage: Stage;
  /** The live time when a rider sent one, or the day that was promised. */
  when: string | null;
  detail: string | null;
  stops: number | null;
  collecting: boolean;
  evidence: (string | null)[];
  /** Room for what floats over the panel and what comes up over its foot. */
  top: number;
  bottom: number;
  height: number;
}) {
  const { horizontalPadding } = useResponsive();
  const { fill, ink, soft } = cloth[stage.cloth];
  const color = { color: ink };
  return (
    <View style={[styles.panel, { backgroundColor: fill, minHeight: height, paddingTop: top + 12, paddingBottom: bottom + 24 }]}>
      <View style={[styles.words, { paddingHorizontal: horizontalPadding }]}>
        <Txt variant="hero" accessibilityLiveRegion="polite" maxFontSizeMultiplier={1.3} style={color}>
          {stage.headline}
        </Txt>
        {when ? (
          <Txt variant="heading" accessibilityRole="text" tabular style={color}>
            {when}
          </Txt>
        ) : null}
        {detail ? (
          <Txt weight="medium" style={color}>
            {detail}
          </Txt>
        ) : null}
      </View>
      {stops !== null ? (
        <View style={{ paddingHorizontal: horizontalPadding }}>
          <Doors before={stops} ink={ink} soft={soft} fill={fill} />
        </View>
      ) : stage.step !== null ? (
        <OrderPath step={stage.step} on={stage.cloth} collecting={collecting} evidence={evidence} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: { justifyContent: "space-between", gap: 28, overflow: "hidden" },
  words: { gap: 6 },
  doors: { flexDirection: "row", alignItems: "center" },
  rider: { width: 30, height: 30, borderRadius: 15, borderWidth: 4, borderColor: "#ffffff" },
  street: { flex: 1, height: 10 },
  door: { width: 30, height: 30, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  yours: { width: 48, height: 48, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
