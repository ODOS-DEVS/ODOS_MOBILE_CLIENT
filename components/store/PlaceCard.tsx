import { Icon, Media, Press, Skeleton, Txt, type IconName } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

const LOGO = 60;
/** How much of the card sits on the cover. */
const OVERLAP = 44;

/** The cover runs up under the clock, and stops growing on a tablet. */
export const coverHeight = (width: number, top: number) => top + Math.min(Math.round(width * 0.46), 280);

export type Figure = { value: string; label: string; icon?: IconName; onPress: () => void };

/** One number, with what it is under it. */
function FigureView({ value, label, icon, onPress }: Figure) {
  const { colors } = useTheme();
  return (
    <Press onPress={onPress} hitSlop={{ top: 4, bottom: 4 }} accessibilityLabel={`${label}: ${value.endsWith("+") ? `from ${value.slice(0, -1)}` : value}`} style={styles.figure}>
      <View style={styles.value}>
        {icon ? <Icon name={icon} size={14} color={colors.accent} filled /> : null}
        <Txt variant="subheading" weight="bold" tabular numberOfLines={1} adjustsFontSizeToFit maxFontSizeMultiplier={1.3}>
          {value}
        </Txt>
      </View>
      <Txt variant="caption" color="muted" numberOfLines={1} maxFontSizeMultiplier={1.3}>
        {label}
      </Txt>
    </Press>
  );
}

/** Whether somewhere is open, as a small lamp and a few words. */
export function OpenLine({ isOpen, children }: { isOpen: boolean; children: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.hours}>
      <View style={[styles.lamp, { backgroundColor: isOpen ? colors.accent : colors.muted }]} />
      <Txt variant="small" weight="medium" numberOfLines={1} style={styles.shrink}>
        {children}
      </Txt>
    </View>
  );
}

/** Who a shop or market is, on a card over the foot of its cover, with the figures that matter before buying. */
export function PlaceCard({
  title,
  logo,
  verified = false,
  about,
  onAbout,
  hours,
  isOpen,
  figures,
  badge,
  inset,
}: {
  title: string;
  logo: React.ComponentProps<typeof Media>["source"];
  verified?: boolean;
  about?: string;
  /** Opens the map. */
  onAbout?: () => void;
  hours?: string | null;
  isOpen: boolean;
  /** Null while they are on their way. */
  figures: Figure[] | null;
  /** The delivery offer. */
  badge?: string | null;
  inset: number;
}) {
  const { colors } = useTheme();
  const aboutLine = about ? (
    <Txt variant="small" color="muted" numberOfLines={1}>
      {about}
    </Txt>
  ) : null;
  return (
    <View style={[styles.card, { marginHorizontal: inset, borderColor: colors.line, backgroundColor: colors.background }]}>
      <View style={styles.head}>
        <Media source={logo} name={title} width={LOGO} style={[styles.logo, { borderColor: colors.line }]} />
        <View style={styles.who}>
          <View style={styles.name} accessible accessibilityRole="header" accessibilityLabel={`${title}${verified ? ", checked by ODOS" : ""}`}>
            <Txt variant="heading" accessibilityRole="none" numberOfLines={2} style={styles.shrink}>
              {title}
            </Txt>
            {verified ? <Icon name="badge-check" size={17} color={colors.accentInk} strokeWidth={2.25} /> : null}
          </View>
          {aboutLine && onAbout ? (
            <Press onPress={onAbout} hitSlop={{ top: 13, bottom: 13 }} accessibilityRole="link" accessibilityLabel={`${about}. See it on the map`}>
              {aboutLine}
            </Press>
          ) : (
            aboutLine
          )}
          {hours ? <OpenLine isOpen={isOpen}>{hours}</OpenLine> : null}
        </View>
      </View>
      {figures === null ? (
        <Skeleton height={44} />
      ) : figures.length ? (
        <View style={[styles.figures, { borderTopColor: colors.line }]}>
          {figures.map((figure) => (
            <FigureView key={figure.label} {...figure} />
          ))}
        </View>
      ) : null}
      {badge ? (
        <View style={[styles.badge, { backgroundColor: colors.accentSoft }]}>
          <Icon name="motorbike" size={16} color={colors.accentInk} />
          <Txt variant="small" weight="semibold" color="accentInk" style={styles.shrink}>
            {badge}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  shrink: { flexShrink: 1 },
  card: { marginTop: -OVERLAP, borderWidth: 1, borderRadius: radius.xl, borderCurve: "continuous", padding: 14, gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  logo: { width: LOGO, height: LOGO, borderRadius: LOGO / 2, borderWidth: 1 },
  who: { flex: 1, minWidth: 0, gap: 2 },
  name: { flexDirection: "row", alignItems: "center", gap: 5 },
  hours: { flexDirection: "row", alignItems: "center", gap: 6 },
  lamp: { width: 7, height: 7, borderRadius: 4 },
  figures: { flexDirection: "row", borderTopWidth: 1, paddingTop: 12 },
  figure: { flex: 1, minWidth: 0, alignItems: "center", gap: 1, paddingHorizontal: 4 },
  value: { flexDirection: "row", alignItems: "center", gap: 4 },
  badge: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 7, borderRadius: radius.md, paddingHorizontal: 12, paddingVertical: 8 },
});
