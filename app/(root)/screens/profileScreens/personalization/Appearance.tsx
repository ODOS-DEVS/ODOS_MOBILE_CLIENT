import { SettingsPage } from "@/components/account/SettingsPage";
import { haptic, Icon, ListRow, RowGroup, type IconName } from "@/components/ui";
import { useTheme, type ThemePreference } from "@/context/ThemeContext";
import React from "react";
import { View } from "react-native";

const LOOKS: { value: ThemePreference; label: string; icon: IconName; description?: string }[] = [
  { value: "system", label: "Same as phone", icon: "smartphone", description: "Follows your phone when it turns dark or light" },
  { value: "light", label: "Light", icon: "sun" },
  { value: "dark", label: "Dark", icon: "moon" },
];

export default function AppearanceScreen() {
  const { colors, preference, choosePreference } = useTheme();
  return (
    <SettingsPage title="Appearance" account={false}>
      <RowGroup>
        {LOOKS.map((look, index) => {
          const selected = preference === look.value;
          return (
            <ListRow
              key={look.value}
              icon={look.icon}
              title={look.label}
              description={look.description}
              divider={index < LOOKS.length - 1}
              accessibilityLabel={selected ? `${look.label}, chosen` : look.label}
              trailing={selected ? <Icon name="check" size={20} color={colors.accentInk} /> : <View />}
              onPress={() => {
                haptic.tap();
                void choosePreference(look.value);
              }}
            />
          );
        })}
      </RowGroup>
    </SettingsPage>
  );
}
