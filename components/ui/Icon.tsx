import { FROM_IONICONS, ICON_SHAPES, type LucideName } from "@/components/ui/iconShapes";
import { useTheme } from "@/context/ThemeContext";
import ExpoIonicons from "@expo/vector-icons/Ionicons";
import React from "react";
import type { ColorValue, StyleProp, ViewStyle } from "react-native";
import Svg, { Circle, Ellipse, Line, Path, Polygon, Polyline, Rect } from "react-native-svg";

type IoniconName = keyof typeof ExpoIonicons.glyphMap;

/** A Lucide name, or one of the Ionicons names older screens still use. */
export type IconName = LucideName | IoniconName;

const TAGS = {
  path: Path,
  circle: Circle,
  rect: Rect,
  line: Line,
  polyline: Polyline,
  polygon: Polygon,
  ellipse: Ellipse,
} as Record<string, React.ComponentType<Record<string, unknown>>>;

/** Shapes where solid means "on": a saved heart, a rated star, a playing clip. */
const SOLID = new Set(["heart", "star", "play", "pause", "stop", "flash", "bookmark"]);

function lucideFor(name: string): LucideName | undefined {
  if (name in ICON_SHAPES) return name as LucideName;
  return FROM_IONICONS[name.replace(/-(outline|sharp)$/, "")];
}

type IconProps = {
  name: IconName;
  size?: number;
  color?: ColorValue;
  /** Fills the shape. Older solid names (`heart`, `star`) are filled already. */
  filled?: boolean;
  strokeWidth?: number;
  style?: StyleProp<ViewStyle>;
};

/** One icon in the website's family. It is decoration: the control around it carries the label. */
export function Icon({ name, size = 20, color, filled, strokeWidth = 2, style }: IconProps) {
  const { colors } = useTheme();
  const ink = (color ?? colors.foreground) as string;
  const lucide = lucideFor(name);

  if (!lucide) {
    return <ExpoIonicons name={name as IoniconName} size={size} color={ink} style={style as never} />;
  }

  const solid = filled ?? SOLID.has(name);
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={solid ? ink : "none"}
      stroke={ink}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={style}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {ICON_SHAPES[lucide].map(([tag, attributes], index) => {
        const Shape = TAGS[tag];
        return <Shape key={index} {...attributes} />;
      })}
    </Svg>
  );
}
