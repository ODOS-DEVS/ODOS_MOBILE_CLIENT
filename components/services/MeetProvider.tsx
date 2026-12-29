import { openProvider } from "@/components/services/ServiceHero";
import { Button, Icon, Media, SectionHeader, Txt } from "@/components/ui";
import { useTheme } from "@/context/ThemeContext";
import { fetchStoreTeam } from "@/services/serviceMarketplaceService";
import type { PublicTeamMember, ServiceDetail } from "@/types/service";
import React, { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

export function MeetProvider({ service }: { service: ServiceDetail }) {
  const { colors } = useTheme();
  const { provider } = service;
  if (!provider) return null;
  const since = provider.memberSince ? new Date(provider.memberSince) : null;
  const facts = [
    provider.verification === "verified" ? ["Credentials", "Checked by ODOS"] : null,
    since && !Number.isNaN(since.getTime()) ? ["On ODOS since", since.toLocaleDateString("en-GB", { month: "long", year: "numeric" })] : null,
    provider.serviceAreas.length ? ["Works across", provider.serviceAreas.join(", ")] : null,
  ].filter((fact) => fact !== null);

  return (
    <View style={styles.wrap}>
      <SectionHeader title={`Meet ${provider.name}`} description={provider.headline ?? undefined} style={styles.head} />
      <Txt>
        {provider.bio ??
          `${provider.name} offers ${service.title} on ODOS${provider.city ? ` from ${provider.city}` : ""}. Ask them anything before you book. Messages are free.`}
      </Txt>
      {provider.credentials.length ? (
        <View style={styles.list}>
          {provider.credentials.map((item) => (
            <View key={item} style={styles.line}>
              <Icon name="award" size={18} color={colors.muted} />
              <Txt variant="label" weight="regular" style={styles.fill}>
                {item}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
      {facts.map(([label, value]) => (
        <View key={label} style={styles.fact}>
          <Txt variant="label" weight="regular" color="muted">
            {label}
          </Txt>
          <Txt variant="label" align="right" style={styles.fill}>
            {value}
          </Txt>
        </View>
      ))}
      <Team storeId={provider.storeId} />
      <Button label="Visit their page" variant="outline" onPress={() => openProvider(provider.storeId)} style={styles.visit} />
    </View>
  );
}

/** The people a provider chose to show. Nothing at all when there are none, or they can't be loaded. */
export function Team({ storeId }: { storeId: string }) {
  const [team, setTeam] = useState<PublicTeamMember[]>([]);
  useEffect(() => {
    let live = true;
    fetchStoreTeam(storeId)
      .then((people) => live && setTeam(people))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [storeId]);
  if (!team.length) return null;
  return (
    <View style={styles.list}>
      <Txt variant="subheading" accessibilityRole="header">
        Who does the work
      </Txt>
      {team.map((person) => (
        <View key={person.id} style={styles.person}>
          <Media source={person.avatarUrl} name={person.fullName} width={44} style={styles.face} />
          <View style={styles.fill}>
            <Txt variant="label">{person.fullName}</Txt>
            {person.roleTitle || person.specialties.length ? (
              <Txt variant="small" color="muted">
                {person.roleTitle ?? person.specialties.join(", ")}
              </Txt>
            ) : null}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 14 },
  head: { marginBottom: 0 },
  list: { gap: 10 },
  line: { flexDirection: "row", gap: 10 },
  fill: { flex: 1 },
  fact: { flexDirection: "row", justifyContent: "space-between", gap: 20 },
  person: { flexDirection: "row", alignItems: "center", gap: 12 },
  face: { width: 44, height: 44, borderRadius: 22 },
  visit: { alignSelf: "flex-start" },
});
