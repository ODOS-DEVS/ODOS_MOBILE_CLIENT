import { Icon } from "@/components/ui";
import React from "react";
import Svg, { Circle, Path } from "react-native-svg";

const KIT_ICONS = { on_foot: "footprints", bike: "bike", car: "car", van: "truck" } as const;

/** What the rider travels by. */
export function VehicleIcon({ type, size = 20, color }: { type: string | null; size?: number; color: string }) {
  if (type === "motorbike") {
    return (
      <Svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        <Path d="m18 14-1-3" />
        <Path d="m3 9 6 2a2 2 0 0 1 2-2h2a2 2 0 0 1 1.99 1.81" />
        <Path d="M8 17h3a1 1 0 0 0 1-1 6 6 0 0 1 6-6 1 1 0 0 0 1-1v-.75A5 5 0 0 0 17 5" />
        <Circle cx={19} cy={17} r={3} />
        <Circle cx={5} cy={17} r={3} />
      </Svg>
    );
  }
  return <Icon name={KIT_ICONS[type as keyof typeof KIT_ICONS] ?? "navigation-2"} size={size} color={color} />;
}
