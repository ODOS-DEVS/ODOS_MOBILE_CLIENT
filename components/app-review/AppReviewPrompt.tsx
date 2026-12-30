import { Button, haptic, Icon, Press, Sheet } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import React from "react";
import { StyleSheet, View } from "react-native";

/** Asks for a rating in the phone's own shop. The stars and the button all open it. */
export function AppReviewPrompt({
  visible,
  title = "Enjoying ODOS?",
  message = "A quick rating helps more people find the shops here.",
  onRate,
  onDismiss,
}: {
  visible: boolean;
  title?: string;
  message?: string;
  onRate: () => void;
  onDismiss: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Sheet
      open={visible}
      onClose={onDismiss}
      title={title}
      description={message}
      footer={
        <>
          <Button full size="lg" variant="accent" label="Rate ODOS" onPress={onRate} />
          <Button full variant="ghost" label="Maybe later" onPress={onDismiss} />
        </>
      }
    >
      <Press
        onPress={() => {
          haptic.tap();
          onRate();
        }}
        accessibilityLabel="Rate ODOS"
      >
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map((star) => (
            <Icon key={star} name="star" size={44} filled color={colors.warning} />
          ))}
        </View>
      </Press>
    </Sheet>
  );
}

const styles = StyleSheet.create({ stars: { flexDirection: "row", justifyContent: "center", gap: 10, paddingVertical: 12 } });
