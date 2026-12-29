import { Badge, formatMoney, haptic, Icon, Press, SectionHeader, Sheet, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ServicePackage } from "@/types/service";
import { formatDuration } from "@/utils/serviceDuration";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

/** Each package with everything in it. Tapping one chooses it. */
export function PackagePlans({
  packages,
  chosen,
  onChoose,
  headed = true,
}: {
  packages: ServicePackage[];
  chosen: string | null;
  onChoose: (id: string) => void;
  headed?: boolean;
}) {
  const { colors } = useTheme();
  const [comparing, setComparing] = useState(false);
  const plans = useMemo(() => packages.filter((pack) => pack.isActive), [packages]);
  // A fact about the menu, so it needs a clear leader among three or more.
  const fullest = useMemo(() => {
    if (plans.length < 3) return null;
    const [first, second] = [...plans].sort((a, b) => b.inclusions.length - a.inclusions.length);
    return first.inclusions.length > second.inclusions.length ? first.id : null;
  }, [plans]);
  const every = [...new Set(plans.flatMap((plan) => plan.inclusions))];
  const comparable = plans.length > 1 && every.some((item) => plans.some((plan) => !plan.inclusions.includes(item)));
  if (!plans.length) return null;

  return (
    <View>
      {headed ? <SectionHeader title="Packages" description="Pick the one that fits. You can still add extras when you book." /> : null}
      <View accessibilityRole="radiogroup" accessibilityLabel="Packages" style={styles.list}>
        {plans.map((plan) => {
          const picked = plan.id === chosen;
          return (
            <Press
              key={plan.id}
              sink={0.99}
              onPress={() => {
                haptic.tap();
                onChoose(plan.id);
              }}
              accessibilityRole="radio"
              accessibilityState={{ checked: picked }}
              accessibilityLabel={[plan.name, formatMoney(plan.price), plan.description, plan.inclusions.length ? `Includes ${plan.inclusions.join(", ")}` : null].filter(Boolean).join(". ")}
              style={[styles.plan, { backgroundColor: colors.surface, borderColor: picked ? colors.foreground : colors.line, borderWidth: picked ? 2 : 1, padding: picked ? 15 : 16 }]}
            >
              <View style={styles.top}>
                <View style={styles.words}>
                  <Txt weight="semibold">{plan.name}</Txt>
                  <Txt variant="heading" tabular>
                    {formatMoney(plan.price)}
                    {plan.minQuantity > 1 ? <Txt variant="small" color="muted">{` each, at least ${plan.minQuantity}`}</Txt> : null}
                  </Txt>
                </View>
                <View style={[styles.mark, { borderColor: picked ? colors.foreground : colors.line, backgroundColor: picked ? colors.foreground : "transparent" }]}>
                  {picked ? <Icon name="check" size={14} strokeWidth={3} color={colors.background} /> : null}
                </View>
              </View>
              {plan.id === fullest ? <Badge label="Most complete" tone="accent" /> : null}
              {plan.description ? (
                <Txt variant="label" weight="regular" color="muted">
                  {plan.description}
                </Txt>
              ) : null}
              {plan.durationMinutes ? (
                <View style={styles.item}>
                  <Icon name="clock" size={16} color={colors.muted} />
                  <Txt variant="label" weight="regular" color="muted">
                    {formatDuration(plan.durationMinutes)}
                  </Txt>
                </View>
              ) : null}
              {plan.inclusions.map((item) => (
                <View key={item} style={styles.item}>
                  <Icon name="check" size={16} color={colors.success} style={styles.tick} />
                  <Txt variant="label" weight="regular" style={styles.words}>
                    {item}
                  </Txt>
                </View>
              ))}
            </Press>
          );
        })}
      </View>
      {comparable && headed ? (
        <Press onPress={() => setComparing(true)} style={styles.compare}>
          <Txt variant="label" weight="semibold">
            Compare what’s included
          </Txt>
          <Icon name="chevron-right" size={16} />
        </Press>
      ) : null}
      <Sheet open={comparing} onClose={() => setComparing(false)} title="What’s included">
        {every.map((item) => (
          <View key={item} style={[styles.row, { borderBottomColor: colors.line }]}>
            <Txt variant="label">{item}</Txt>
            <View style={styles.in}>
              {plans.map((plan) => {
                const has = plan.inclusions.includes(item);
                return (
                  <View key={plan.id} accessible accessibilityLabel={`${plan.name}, ${has ? "included" : "not included"}`} style={styles.item}>
                    <Icon name={has ? "check" : "minus"} size={15} color={has ? colors.success : colors.muted} />
                    <Txt variant="small" color={has ? "foreground" : "muted"}>
                      {plan.name}
                    </Txt>
                  </View>
                );
              })}
            </View>
          </View>
        ))}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: 12 },
  plan: { borderRadius: radius.lg, gap: 9, alignItems: "flex-start" },
  top: { flexDirection: "row", gap: 12, alignSelf: "stretch" },
  words: { flex: 1, minWidth: 0 },
  mark: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: "center", justifyContent: "center" },
  item: { flexDirection: "row", alignItems: "center", gap: 8 },
  tick: { alignSelf: "flex-start", marginTop: 2 },
  compare: { flexDirection: "row", alignItems: "center", gap: 2, minHeight: 48, alignSelf: "flex-start", marginTop: 4 },
  row: { gap: 6, paddingBottom: 14, borderBottomWidth: 1 },
  in: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 4 },
});
