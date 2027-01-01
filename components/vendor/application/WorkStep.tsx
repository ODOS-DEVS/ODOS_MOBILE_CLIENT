import { Button, Chip, ErrorState, haptic, IconButton, Media, Press, Icon, Skeleton, TextField, Txt } from "@/components/ui";
import { Ask, BigChoice, type StepProps } from "@/components/vendor/application/parts";
import { SearchBox } from "@/components/vendor/orders/SearchBox";
import { PhotoSourceSheet } from "@/components/vendor/PhotoSourceSheet";
import { radius } from "@/constants/theme";
import { useTheme } from "@/context/ThemeContext";
import type { ServiceCategory } from "@/types/service";
import { MOST, travels, WORK_PLACES } from "@/utils/sellerApplication";
import React, { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

type Trades = { data?: ServiceCategory[]; error?: unknown; refresh: () => Promise<void> };

export function WorkStep({ draft, change, problem, trades }: StepProps & { trades: Trades }) {
  return (
    <View>
      <Ask
        label="What do you do?"
        hint={draft.trades.length ? `${draft.trades.length} of ${MOST.trades} chosen. The first one is your main trade.` : `Choose up to ${MOST.trades}. Customers search by these.`}
        error={problem("trades")}
      >
        <TradePicker trades={trades} chosen={draft.trades} onChange={(next) => change({ trades: next })} />
      </Ask>
      <Ask label="Where does the work happen?" hint="Choose every one that applies." error={problem("modes")}>
        {WORK_PLACES.map((place) => {
          const selected = draft.modes.includes(place.value);
          return (
            <BigChoice
              key={place.value}
              many
              title={place.label}
              description={place.hint}
              selected={selected}
              onPress={() => change({ modes: selected ? draft.modes.filter((value) => value !== place.value) : [...draft.modes, place.value] })}
            />
          );
        })}
      </Ask>
      {/* Someone who never leaves the salon has no areas to name. */}
      {travels(draft) ? (
        <TypedList
          label="Areas you travel to"
          help="Towns, suburbs or neighbourhoods. Customers outside these won’t be shown to you."
          placeholder="Madina"
          values={draft.areas}
          most={MOST.areas}
          onChange={(areas) => change({ areas })}
          error={problem("areas")}
        />
      ) : null}
      <Ask label="Can customers visit you?" hint="A shop, salon, studio or workshop with an address. No is a normal answer for a trade that works on the move." error={problem("premises")}>
        <View style={styles.chips}>
          <Chip label="Yes, I have a place" selected={draft.premises === true} onPress={() => change({ premises: true })} />
          <Chip label="No, I work on the move" selected={draft.premises === false} onPress={() => change({ premises: false })} />
        </View>
      </Ask>
      <TextField
        label="Years doing this work"
        hint="Optional"
        value={draft.years}
        onChangeText={(text) => {
          const years = text.replace(/\D/g, "").slice(0, 2);
          if (!years || Number(years) <= 70) change({ years });
        }}
        keyboardType="number-pad"
        placeholder="8"
        helperText="Shown on your profile."
      />
      <TypedList
        label="Certifications, licences or training"
        optional
        help="Anything that backs up your work. The verification team reads these."
        placeholder="Certified electrician (GhIE)"
        values={draft.qualifications}
        most={MOST.qualifications}
        maxLength={200}
        onChange={(qualifications) => change({ qualifications })}
      />
      <Portfolio draft={draft} change={change} />
    </View>
  );
}

/** Never typed by hand: a trade nobody has listed is a business nobody can find. */
function TradePicker({ trades, chosen, onChange }: { trades: Trades; chosen: string[]; onChange: (next: string[]) => void }) {
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const words = query.trim().toLowerCase();
    const all = trades.data ?? [];
    return all
      .filter((parent) => !parent.parentId)
      .map((parent) => ({
        parent,
        children: all.filter((child) => child.parentId === parent.id && (!words || `${child.title} ${parent.title}`.toLowerCase().includes(words))),
      }))
      .filter((group) => group.children.length);
  }, [query, trades.data]);

  if (!trades.data) return trades.error ? <ErrorState error={trades.error} onRetry={() => void trades.refresh()} /> : <Skeleton height={140} />;
  const toggle = (slug: string) => {
    if (chosen.includes(slug)) onChange(chosen.filter((value) => value !== slug));
    else if (chosen.length < MOST.trades) onChange([...chosen, slug]);
    else haptic.warning();
  };
  const named = chosen.map((slug) => trades.data!.find((trade) => trade.slug === slug)).filter((trade): trade is ServiceCategory => Boolean(trade));
  return (
    <View style={styles.trades}>
      {named.length ? (
        <View style={styles.chips}>
          {named.map((trade) => (
            <Chip key={trade.slug} label={trade.title} selected onRemove={() => toggle(trade.slug)} />
          ))}
        </View>
      ) : null}
      <SearchBox value={query} onChange={setQuery} label="Search trades" placeholder="Plumbing, catering, tutoring" />
      {groups.map(({ parent, children }) => (
        <View key={parent.id} style={styles.group}>
          <Txt variant="small" color="muted">
            {parent.title}
          </Txt>
          <View style={styles.chips}>
            {children
              .filter((child) => !chosen.includes(child.slug))
              .map((child) => (
                <Chip key={child.slug} label={child.title} disabled={chosen.length >= MOST.trades} onPress={() => toggle(child.slug)} />
              ))}
          </View>
        </View>
      ))}
      {!groups.length ? <Txt color="muted">{`Nothing matches “${query.trim()}”. Try a broader word.`}</Txt> : null}
    </View>
  );
}

function TypedList({
  label,
  help,
  placeholder,
  values,
  most,
  onChange,
  error,
  optional = false,
  maxLength = 120,
}: {
  label: string;
  help: string;
  placeholder: string;
  values: string[];
  most: number;
  onChange: (next: string[]) => void;
  error?: string;
  optional?: boolean;
  maxLength?: number;
}) {
  const [text, setText] = useState("");
  const full = values.length >= most;
  const add = () => {
    const value = text.trim();
    if (value && !full && !values.some((kept) => kept.toLowerCase() === value.toLowerCase())) onChange([...values, value]);
    setText("");
  };
  return (
    <View style={styles.list}>
      <TextField
        label={label}
        hint={optional ? "Optional" : undefined}
        value={text}
        onChangeText={setText}
        onSubmitEditing={add}
        // Left in the box, it would be lost when the application is sent.
        onBlur={add}
        submitBehavior="submit"
        returnKeyType="done"
        editable={!full}
        maxLength={maxLength}
        placeholder={full ? `That is all ${most}` : placeholder}
        helperText={help}
        errorMessage={error}
        containerStyle={styles.flush}
        trailing={text.trim() ? <IconButton icon="plus" label={`Add ${text.trim()}`} onPress={add} size={40} /> : undefined}
      />
      {values.length ? (
        <View style={styles.chips}>
          {values.map((value) => (
            <Chip key={value} label={value} selected onRemove={() => onChange(values.filter((kept) => kept !== value))} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

function Portfolio({ draft, change }: Pick<StepProps, "draft" | "change">) {
  const { colors } = useTheme();
  const [picking, setPicking] = useState(false);
  // Sent photos replace the ones on file, so old and new are never mixed.
  const kept = draft.portfolio.some((photo) => !photo.file);
  const room = kept ? MOST.portfolio : MOST.portfolio - draft.portfolio.length;
  return (
    <Ask label="Photos of your work" hint={`Up to ${MOST.portfolio}. Finished jobs convince customers far better than a logo.`}>
      {draft.portfolio.length ? (
        <View style={styles.photos}>
          {draft.portfolio.map((photo, index) => (
            <View key={photo.uri} style={styles.photo}>
              <Media source={photo.uri} name="Your work" alt={`Your work, photo ${index + 1}`} style={styles.picture} />
              {photo.file ? (
                <Press
                  onPress={() => change({ portfolio: draft.portfolio.filter((_, at) => at !== index) })}
                  accessibilityLabel={`Remove photo ${index + 1}`}
                  hitSlop={8}
                  style={[styles.remove, { backgroundColor: colors.scrim }]}
                >
                  <Icon name="x" size={16} color={colors.onImage} />
                </Press>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}
      {room > 0 ? <Button label={kept ? "Replace these photos" : draft.portfolio.length ? "Add more" : "Add photos"} icon="camera" variant="outline" onPress={() => setPicking(true)} /> : null}
      <PhotoSourceSheet
        open={picking}
        onClose={() => setPicking(false)}
        title="Photos of your work"
        limit={room}
        onPicked={(files) =>
          change({ portfolio: [...(kept ? [] : draft.portfolio), ...files.map((file) => ({ uri: file.uri, file }))].slice(0, MOST.portfolio) })
        }
      />
    </Ask>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  trades: { gap: 14 },
  group: { gap: 8 },
  list: { gap: 10, marginBottom: 22 },
  flush: { marginBottom: 0 },
  photos: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  photo: { width: "30%", aspectRatio: 1 },
  picture: { width: "100%", height: "100%", borderRadius: radius.md },
  remove: { position: "absolute", top: 6, right: 6, width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center" },
});
