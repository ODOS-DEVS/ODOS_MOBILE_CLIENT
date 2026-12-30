import { BottomBar, Button, ErrorState, Icon, Media, Press, Txt } from "@/components/ui";
import { ClothButton, ClothPanel } from "@/components/vendor/ClothPanel";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { SellerSection } from "@/components/vendor/SellerSection";
import { MemberSheet } from "@/components/vendor/services/MemberSheet";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { listTeam } from "@/services/vendorServicesService";
import type { TeamMember } from "@/types/service";
import { plural } from "@/utils/sellerFigures";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** The people who do the work. */
export default function VendorTeamScreen() {
  const { data, error, refresh, isRefreshing } = useSellerQuery("team", listTeam);
  // Counted, so each new person starts with an empty form.
  const [editing, setEditing] = useState<{ member: TeamMember | null; key: number } | null>(null);
  const [open, setOpen] = useState(false);
  const edit = (member: TeamMember | null) => {
    setEditing((now) => ({ member, key: (now?.key ?? 0) + 1 }));
    setOpen(true);
  };
  const here = data?.filter((member) => member.isActive) ?? [];
  const left = data?.filter((member) => !member.isActive) ?? [];
  return (
    <SellerScreen
      requires="services"
      footer={
        data?.length ? (
          <BottomBar>
            <Button label="Add someone" icon="user-plus" variant="accent" size="lg" onPress={() => edit(null)} style={styles.fill} />
          </BottomBar>
        ) : null
      }
    >
      {!data ? (
        error ? <ErrorState error={error} title="We couldn’t load your team" retrying={isRefreshing} onRetry={() => void refresh()} /> : <SellerSkeleton rows={4} />
      ) : (
        <SellerScroll onRefresh={() => void refresh()} isRefreshing={isRefreshing} gap={18}>
          <Txt variant="title">Your team</Txt>
          {data.length ? (
            <>
              <Txt color="muted">{`${plural(here.length, "person", "people")} you can send to a booking.`}</Txt>
              <View style={styles.people}>
                {here.map((member) => (
                  <Person key={member.id} member={member} onPress={() => edit(member)} />
                ))}
              </View>
              {left.length ? (
                <SellerSection title="No longer working here" style={styles.past}>
                  {left.map((member) => (
                    <Person key={member.id} member={member} onPress={() => edit(member)} />
                  ))}
                </SellerSection>
              ) : null}
            </>
          ) : (
            <ClothPanel tone="rose" title="It’s just you so far" body="Add the people who work with you. Then choose who goes to each booking, and show them on your page if you like.">
              <ClothButton tone="rose" icon="user-plus" label="Add someone" onPress={() => edit(null)} />
            </ClothPanel>
          )}
        </SellerScroll>
      )}
      {editing ? <MemberSheet key={editing.key} open={open} onClose={() => setOpen(false)} member={editing.member} count={data?.length ?? 0} onSaved={() => void refresh()} /> : null}
    </SellerScreen>
  );
}

/** Who they are, what they do, and who can see them. */
function Person({ member, onPress }: { member: TeamMember; onPress: () => void }) {
  const { colors } = useTheme();
  const seen = member.isPublic && member.isActive;
  const said = seen ? "Shown on your page" : "Only you see them";
  return (
    <Press
      onPress={onPress}
      sink={0.985}
      accessibilityLabel={[member.fullName, member.roleTitle, member.specialties.join(", "), said].filter(Boolean).join(". ")}
      accessibilityHint="Opens their details"
      style={[styles.person, { backgroundColor: colors.surfaceMuted }]}
    >
      <Media source={member.avatarUrl} name={member.fullName} width={60} style={styles.face} />
      <View style={styles.words}>
        <Txt variant="subheading">{member.fullName}</Txt>
        {member.roleTitle ? <Txt variant="label">{member.roleTitle}</Txt> : null}
        {member.specialties.length ? (
          <Txt variant="small" color="muted">
            {member.specialties.join(", ")}
          </Txt>
        ) : null}
        <View style={styles.seen}>
          <Icon name={seen ? "eye" : "eye-off"} size={15} color={colors.muted} />
          <Txt variant="small" color="muted" style={styles.fill}>
            {said}
          </Txt>
        </View>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  people: { gap: 10 },
  past: { marginTop: 14 },
  person: { flexDirection: "row", alignItems: "flex-start", gap: 14, borderRadius: radius.lg, borderCurve: "continuous", padding: 16 },
  face: { width: 60, height: 60, borderRadius: 30 },
  words: { flex: 1, minWidth: 0, gap: 2 },
  seen: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
});
