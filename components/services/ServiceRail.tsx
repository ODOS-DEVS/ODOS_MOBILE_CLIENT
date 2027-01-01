import ServiceCard from "@/components/cards/ServiceCard";
import { Icon, Media, Press, SectionHeader, Txt } from "@/components/ui";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceSummary } from "@/types/service";
import { router } from "expo-router";
import React from "react";
import { FlatList, StyleSheet, View } from "react-native";

const WIDTH = 176;

type RailProps = {
  title: string;
  services: ServiceSummary[];
  inset: number;
};

export function ServiceRail({ title, services, inset, showBooking, onSeeAll }: RailProps & { showBooking?: boolean; onSeeAll?: () => void }) {
  return (
    <View>
      <View style={{ paddingHorizontal: inset }}>
        <SectionHeader title={title} onAction={onSeeAll} />
      </View>
      <FlatList
        horizontal
        data={services}
        keyExtractor={(item) => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: inset, gap: 12 }}
        renderItem={({ item }) => <ServiceCard service={item} width={WIDTH} showBooking={showBooking} />}
      />
    </View>
  );
}

/** The people behind these services, each once, opening their own page. */
export function ProviderRail({ title, services, inset }: RailProps) {
  const { colors } = useTheme();
  const providers = [...new Map(services.filter((item) => item.providerName).map((item) => [item.storeId, item])).values()];
  if (providers.length < 2) return null;
  return (
    <View>
      <View style={{ paddingHorizontal: inset }}>
        <SectionHeader title={title} />
      </View>
      <FlatList
        horizontal
        data={providers}
        keyExtractor={(item) => item.storeId}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: inset, gap: 12 }}
        renderItem={({ item }) => {
          const listed = services.filter((service) => service.storeId === item.storeId).length;
          const about = [item.providerCity, `${listed} ${listed === 1 ? "service" : "services"}`].filter(Boolean).join(", ");
          return (
            <Press
              sink={0.98}
              onPress={() => router.push({ pathname: "/(root)/screens/services/provider/[storeId]", params: { storeId: item.storeId } })}
              accessibilityLabel={`${item.providerName}, ${about}`}
              accessibilityHint="Opens their page"
              style={[styles.provider, { borderColor: colors.line }]}
            >
              <Media source={null} name={item.providerName!} width={44} style={styles.face} />
              <View style={styles.words}>
                <View style={styles.named}>
                  <Txt variant="label" numberOfLines={1} style={styles.shrink}>
                    {item.providerName}
                  </Txt>
                  {item.providerVerification === "verified" ? <Icon name="badge-check" size={15} color={colors.accentInk} /> : null}
                </View>
                <Txt variant="caption" color="muted" numberOfLines={1}>
                  {about}
                </Txt>
              </View>
            </Press>
          );
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  provider: { width: 232, flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: radius.lg, borderCurve: "continuous", padding: 12 },
  face: { width: 44, height: 44, borderRadius: 22 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  named: { flexDirection: "row", alignItems: "center", gap: 4 },
  shrink: { flexShrink: 1 },
});
