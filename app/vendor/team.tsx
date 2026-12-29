import { EmptyState, ErrorState, IconButton, ListRow, Media, Txt } from "@/components/ui";
import { SellerScreen, SellerScroll, SellerSkeleton } from "@/components/vendor/SellerScreen";
import { MemberSheet } from "@/components/vendor/services/MemberSheet";
import { useTheme } from "@/context/ThemeContext";
import { useSellerQuery } from "@/hooks/useSellerQuery";
import { listTeam } from "@/services/vendorServicesService";
import type { TeamMember } from "@/types/service";
import React, { useState } from "react";
import { StyleSheet, View } from "react-native";

/** The people who do the work. */
export default function VendorTeamScreen() {
  const { colors } = useTheme();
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
  const row = (member: TeamMember) => (
    <ListRow
      key={member.id}
      leading={<Media source={member.avatarUrl} name={member.fullName} width={44} style={styles.face} />}
      title={member.fullName}
      description={[member.roleTitle, member.specialties.join(", ")].filter(Boolean).join("\n") || undefined}
      badge={member.isPublic && member.isActive ? { label: "On your page", tone: "success" } : undefined}
      divider
      onPress={() => edit(member)}
    />
  );
  return (
    <SellerScreen title="Team" requires="services" actions={data?.length ? <IconButton icon="user-plus" label="Add someone" onPress={() => edit(null)} /> : null}>
      {!data ? (
        error ? <ErrorState error={error} title="We couldn’t load your team" retrying={isRefreshing} onRetry={() => void refresh()} /> : <SellerSkeleton rows={4} />
      ) : (
        <SellerScroll onRefresh={() => void refresh()} isRefreshing={isRefreshing} gap={22}>
          {data.length ? (
            <>
              <Txt color="muted">The people who do the work. Assign them to bookings so you can see who is going where.</Txt>
              {here.length ? <View style={[styles.rows, { borderTopColor: colors.line }]}>{here.map(row)}</View> : null}
              {left.length ? (
                <View style={styles.left}>
                  <Txt variant="label" color="muted">
                    No longer working here
                  </Txt>
                  <View style={[styles.rows, { borderTopColor: colors.line }]}>{left.map(row)}</View>
                </View>
              ) : null}
            </>
          ) : (
            <EmptyState icon="users" title="It’s just you so far" message="If other people do the work with you, add them here. You can then choose who goes to each booking." action={{ label: "Add someone", onPress: () => edit(null) }} />
          )}
        </SellerScroll>
      )}
      {editing ? <MemberSheet key={editing.key} open={open} onClose={() => setOpen(false)} member={editing.member} count={data?.length ?? 0} onSaved={() => void refresh()} /> : null}
    </SellerScreen>
  );
}

const styles = StyleSheet.create({
  face: { width: 44, height: 44, borderRadius: 22 },
  rows: { marginHorizontal: -16, borderTopWidth: 1 },
  left: { gap: 10 },
});
