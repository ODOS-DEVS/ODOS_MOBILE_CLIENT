import { Icon, type IconName } from "@/components/ui/Icon";
import ExpoIonicons from "@expo/vector-icons/Ionicons";
import React from "react";
import type { ColorValue, StyleProp, TextStyle } from "react-native";

type Props = {
  name: keyof typeof ExpoIonicons.glyphMap;
  size?: number;
  color?: ColorValue;
  style?: StyleProp<TextStyle>;
};

/**
 * Lets screens written for Ionicons draw the website's icons without being
 * rewritten. New work uses `Icon`.
 */
export function Ionicons({ name, size, color, style }: Props) {
  return <Icon name={name as IconName} size={size} color={color} style={style as never} />;
}

Ionicons.glyphMap = ExpoIonicons.glyphMap;
